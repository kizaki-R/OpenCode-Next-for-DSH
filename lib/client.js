/**
 * DSH 訊息與工具轉換至 OpenAI Chat Completions 格式（純共用轉換工具）。
 */

export function flattenText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'text' && typeof block.text === 'string') parts.push(block.text);
  }
  return parts.join('\n');
}

function imageAttachmentRef(block) {
  const ref = block?.attachment;
  if (!ref || typeof ref !== 'object') return null;
  if (typeof ref.attachmentId !== 'string' || ref.attachmentId === '') return null;
  return ref;
}

function attachmentDigest(ref) {
  const id = typeof ref?.attachmentId === 'string' ? ref.attachmentId : '';
  return id.startsWith('sha256:') ? id.slice(0, 15) : id.slice(0, 14);
}

export function offloadedImageText(ref) {
  return `[image omitted to fit request image limits; attachment ${attachmentDigest(ref)}…]`;
}

export function textOnlyImageText(ref) {
  return `[image omitted because this model accepts text only; attachment ${attachmentDigest(ref)}…]`;
}

export function fileHandleText(ref) {
  const name = typeof ref?.name === 'string' && ref.name !== '' ? ` "${ref.name}"` : '';
  const mediaType = typeof ref?.mediaType === 'string' ? ` ${ref.mediaType}` : '';
  const bytes = Number.isFinite(ref?.bytes) ? ` ${ref.bytes} bytes` : '';
  return `[file${name}${mediaType}${bytes}; attachment ${attachmentDigest(ref)}…]`;
}

export function collectImageRefs(dshMessages) {
  const refs = new Map();
  if (!Array.isArray(dshMessages)) return refs;
  for (const msg of dshMessages) {
    if (!msg || !Array.isArray(msg.content)) continue;
    for (const block of msg.content) {
      if (!block || block.type !== 'image' || block.offloaded === true) continue;
      const ref = imageAttachmentRef(block);
      if (ref !== null && !refs.has(ref.attachmentId)) refs.set(ref.attachmentId, ref);
    }
  }
  return refs;
}

export function convertMessages(dshMessages, options = {}) {
  if (!Array.isArray(dshMessages)) return [];

  const imageUrls = options.imageUrls instanceof Map ? options.imageUrls : new Map();
  const imageSupported = options.imageSupported !== false;

  const out = [];
  const systemParts = [];
  if (typeof options.system === 'string' && options.system.trim() !== '') {
    systemParts.push(options.system);
  }
  let sawSystem = false;

  function imageBlockPart(block) {
    const ref = imageAttachmentRef(block);
    if (ref === null) return null;
    if (block.offloaded === true || !imageSupported) {
      const text = block.offloaded === true ? offloadedImageText(ref) : textOnlyImageText(ref);
      return { type: 'text', text };
    }
    const url = imageUrls.get(ref.attachmentId);
    if (typeof url !== 'string' || url === '') return { type: 'text', text: textOnlyImageText(ref) };
    return { type: 'image_url', image_url: { url } };
  }

  for (const msg of dshMessages) {
    if (!msg) continue;

    const role = msg.role === 'human' ? 'user' : msg.role;

    if (role === 'system' || role === 'developer') {
      const text = flattenText(msg.content);
      if (!sawSystem && out.length === 0) {
        sawSystem = true;
        if (text.trim() !== '' && !systemParts.includes(text)) systemParts.push(text);
        continue;
      }
      if (text.trim() !== '') out.push({ role: 'system', content: text });
      continue;
    }

    if (role === 'user') {
      if (typeof msg.content === 'string') {
        out.push({ role: 'user', content: msg.content });
        continue;
      }
      if (!Array.isArray(msg.content)) continue;
      const parts = [];
      for (const block of msg.content) {
        if (!block || typeof block !== 'object') continue;
        if (block.type === 'text') {
          parts.push({ type: 'text', text: block.text || '' });
        } else if (block.type === 'image') {
          const part = imageBlockPart(block);
          if (part !== null) parts.push(part);
        } else if (block.type === 'file') {
          parts.push({ type: 'text', text: fileHandleText(block.attachment) });
        }
      }
      if (parts.length === 0) continue;
      out.push({
        role: 'user',
        content: parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts
      });
      continue;
    }

    if (role === 'assistant') {
      let textContent = '';
      let reasoningContent = '';
      const toolCalls = [];
      if (typeof msg.content === 'string') {
        textContent = msg.content;
      } else if (Array.isArray(msg.content)) {
        for (const block of msg.content) {
          if (!block || typeof block !== 'object') continue;
          if (block.type === 'text') {
            textContent += block.text || '';
          } else if (block.type === 'reasoning') {
            reasoningContent += block.text || '';
          } else if (block.type === 'tool-call') {
            toolCalls.push({
              id: block.id,
              type: 'function',
              function: {
                name: block.name,
                arguments:
                  typeof block.arguments === 'string'
                    ? block.arguments
                    : JSON.stringify(block.arguments || {})
              }
            });
          }
        }
      }
      if (textContent === '' && toolCalls.length === 0) continue;
      const assistantMsg = { role: 'assistant', content: textContent };
      if (reasoningContent !== '') assistantMsg.reasoning_content = reasoningContent;
      if (toolCalls.length > 0) assistantMsg.tool_calls = toolCalls;
      out.push(assistantMsg);
      continue;
    }

    if (role === 'tool' || msg.toolCallId) {
      let content = flattenText(msg.content);
      if (Array.isArray(msg.content)) {
        const extras = [];
        for (const block of msg.content) {
          if (!block || typeof block !== 'object') continue;
          if (block.type === 'image') {
            const ref = imageAttachmentRef(block);
            if (ref !== null) extras.push(textOnlyImageText(ref));
          } else if (block.type === 'file') {
            extras.push(fileHandleText(block.attachment));
          }
        }
        if (extras.length > 0) content = [content, ...extras].filter(Boolean).join('\n');
      }
      out.push({
        role: 'tool',
        tool_call_id: msg.toolCallId || msg.id,
        content
      });
      continue;
    }
  }

  const systemText = systemParts.filter(Boolean).join('\n\n');
  return systemText === '' ? out : [{ role: 'system', content: systemText }, ...out];
}

export function convertTools(dshTools) {
  if (!Array.isArray(dshTools) || dshTools.length === 0) return undefined;

  return dshTools.map((t) => {
    if (t.type === 'function' && t.function) {
      return t;
    }
    return {
      type: 'function',
      function: {
        name: t.name,
        description: t.description || '',
        parameters: t.parameters || { type: 'object', properties: {} }
      }
    };
  });
}
