import React, { useCallback, useEffect, useRef, useState } from 'react';

const SUPPORTED_SIZES = [11, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48];

const hasHtmlMarkup = (val) => /<\/?[a-z][\s\S]*>/i.test(val || '');

const escapeHtml = (text) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const plainTextToHtml = (text) => {
  if (!text) return '';
  if (hasHtmlMarkup(text)) return text;
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, '<br>')}</p>`)
    .filter((p) => p !== '<p></p>');
  return paragraphs.join('') || '';
};

const cleanPastedHtml = (rawHtml) => {
  if (!rawHtml) return '';

  const html = rawHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<xml[\s\S]*?<\/xml>/gi, '')
    .replace(/<o:p[\s\S]*?<\/o:p>/gi, '')
    .replace(/<\/?o:[^>]*>/gi, '')
    .replace(/<\/?w:[^>]*>/gi, '')
    .replace(/<\/?m:[^>]*>/gi, '');

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const body = doc.body;

  // Convert Word headings (MsoHeading, MsoTitle, etc.) to semantic headings
  const allParagraphs = Array.from(body.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6'));
  allParagraphs.forEach((p) => {
    const className = (p.getAttribute('class') || '').toLowerCase();
    let targetTag = null;

    if (className.includes('msoheading1') || className.includes('heading 1') || className.includes('msotitle')) {
      targetTag = 'h1';
    } else if (className.includes('msoheading2') || className.includes('heading 2') || className.includes('msosubtitle')) {
      targetTag = 'h2';
    } else if (className.includes('msoheading3') || className.includes('heading 3')) {
      targetTag = 'h3';
    } else if (className.includes('msoheading4') || className.includes('heading 4')) {
      targetTag = 'h4';
    } else if (className.includes('msoheading5') || className.includes('heading 5')) {
      targetTag = 'h5';
    } else if (className.includes('msoheading6') || className.includes('heading 6')) {
      targetTag = 'h6';
    }

    if (targetTag && p.tagName.toLowerCase() !== targetTag) {
      const heading = doc.createElement(targetTag);
      heading.innerHTML = p.innerHTML;
      p.parentNode.replaceChild(heading, p);
    }
  });

  // Convert Word list paragraphs into semantic <ul> / <ol> (works inside WordSection wrappers too)
  const listParagraphs = Array.from(body.querySelectorAll('p, div')).filter((el) => {
    const cls = (el.getAttribute('class') || '').toLowerCase();
    const style = (el.getAttribute('style') || '').toLowerCase().replace(/\s+/g, '');
    return cls.includes('msolistparagraph') || style.includes('mso-list:');
  });

  let activeList = null;
  let activeListType = null;
  let activeListParent = null;

  listParagraphs.forEach((el) => {
    const parent = el.parentNode;
    if (!parent) return;

    const rawText = el.textContent.trim();
    const isNumbered = /^[0-9]+[.)]|^[a-zA-Z][.)]|^[ivxIVX]+[.)]/.test(rawText);
    const listType = isNumbered ? 'ol' : 'ul';

    const spans = Array.from(el.querySelectorAll('span'));
    for (const span of spans) {
      const sStyle = (span.getAttribute('style') || '').toLowerCase().replace(/\s+/g, '');
      const sText = span.textContent.trim();
      if (
        sStyle.includes('mso-list:ignore') ||
        sStyle.includes('symbol') ||
        sStyle.includes('wingdings') ||
        /^[·•o\-–—\u00a7\uf0a7\uf0b7]$/.test(sText) ||
        /^[0-9]+[.)]$/.test(sText)
      ) {
        span.parentNode.removeChild(span);
      }
    }

    const prevSibling = el.previousElementSibling;
    const isContiguous =
      activeList &&
      activeListType === listType &&
      activeListParent === parent &&
      prevSibling === activeList;

    if (!isContiguous) {
      activeList = doc.createElement(listType);
      activeListType = listType;
      activeListParent = parent;
      parent.insertBefore(activeList, el);
    }

    const li = doc.createElement('li');
    li.innerHTML = el.innerHTML.trim();
    activeList.appendChild(li);
    parent.removeChild(el);
  });

  const cleanNode = (node) => {
    if (node.nodeType === 1) {
      const tag = node.tagName.toLowerCase();
      if (['style', 'script', 'meta', 'link', 'xml', 'head', 'title', 'iframe', 'object', 'embed'].includes(tag)) {
        node.parentNode.removeChild(node);
        return;
      }

      // Strip event handlers & unsafe hrefs
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) node.removeAttribute(attr.name);
        if (name === 'href' && attr.value.trim().toLowerCase().startsWith('javascript:')) {
          node.removeAttribute('href');
        }
      });

      if (tag === 'table') {
        node.setAttribute('class', 'product-desc-table');
      } else {
        node.removeAttribute('class');
      }
      node.removeAttribute('id');

      const insideHeading = Boolean(node.closest('h1, h2, h3, h4, h5, h6'));
      const styleAttr = node.getAttribute('style');
      if (styleAttr) {
        const validRules = [];
        const rules = styleAttr.split(';').map((r) => r.trim()).filter(Boolean);
        for (const rule of rules) {
          const colonIdx = rule.indexOf(':');
          if (colonIdx === -1) continue;
          const prop = rule.substring(0, colonIdx).trim().toLowerCase();
          const val = rule.substring(colonIdx + 1).trim();
          const valLower = val.toLowerCase();

          if (prop.startsWith('mso-') || prop.startsWith('-mso-') || prop.startsWith('tab-stops')) continue;
          // Drop pasted white/dark page background fills from external docs
          if ((prop === 'background-color' || prop === 'background') && !valLower.includes('yellow')) {
            continue;
          }
          // Let headings use site green (#0A6738) rather than pasted Word default black/windowtext
          if (prop === 'color' && (valLower === 'windowtext' || (insideHeading && (valLower === 'black' || valLower === '#000' || valLower === '#000000' || valLower === 'rgb(0, 0, 0)')))) {
            continue;
          }

          if ([
            'color', 'background-color', 'font-weight', 'font-style', 'text-decoration',
            'text-align', 'font-size', 'font-family', 'border', 'border-collapse',
            'border-spacing', 'padding', 'margin', 'margin-left', 'margin-right',
            'width', 'max-width', 'line-height', 'vertical-align'
          ].includes(prop)) {
            validRules.push(`${prop}: ${val}`);
          }
        }

        if (validRules.length > 0) {
          node.setAttribute('style', validRules.join('; '));
        } else {
          node.removeAttribute('style');
        }
      }

      Array.from(node.childNodes).forEach(cleanNode);
    }
  };

  Array.from(body.childNodes).forEach(cleanNode);
  return body.innerHTML;
};

const RichTextEditor = ({ value = '', onChange, syncKey }) => {
  const editorRef = useRef(null);
  const savedSelectionRef = useRef(null);

  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [currentFontFamily, setCurrentFontFamily] = useState('Poppins');
  const [currentFontSize, setCurrentFontSize] = useState('15px');
  const [isBoldActive, setIsBoldActive] = useState(false);
  const [isItalicActive, setIsItalicActive] = useState(false);
  const [isUnderlineActive, setIsUnderlineActive] = useState(false);
  const [isStrikeActive, setIsStrikeActive] = useState(false);
  const [activeAlignment, setActiveAlignment] = useState('left');
  const [activeHeading, setActiveHeading] = useState('p');

  // Sync editor DOM when opening/switching records, toggling HTML mode, or updated externally
  useEffect(() => {
    if (editorRef.current && !isHtmlMode) {
      const isFocused = editorRef.current === document.activeElement || editorRef.current.contains(document.activeElement);
      if (!isFocused) {
        const normalized = plainTextToHtml(value || '');
        if (editorRef.current.innerHTML !== normalized) {
          editorRef.current.innerHTML = normalized;
        }
      }
    }
  }, [value, syncKey, isHtmlMode]);

  const emitChange = () => {
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const updateActiveFormatting = useCallback(() => {
    if (isHtmlMode || !editorRef.current) return;
    try {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      let node = sel.anchorNode;
      if (!node || !editorRef.current.contains(node)) return;
      if (node.nodeType === 3) node = node.parentNode;
      if (!node || node.nodeType !== 1) return;

      const computed = window.getComputedStyle(node);

      const rawFont = (computed.fontFamily || '').replace(/['"]/g, '').split(',')[0].trim();
      const matchedFont = ['Poppins', 'Inter', 'Arial', 'Georgia', 'Courier New', 'Times New Roman'].find(
        (f) => f.toLowerCase() === rawFont.toLowerCase()
      );
      setCurrentFontFamily(matchedFont || 'Poppins');

      const pxVal = parseInt(computed.fontSize, 10);
      if (!isNaN(pxVal)) {
        let closest = 16;
        let minDiff = 999;
        for (const s of SUPPORTED_SIZES) {
          const diff = Math.abs(pxVal - s);
          if (diff < minDiff) {
            minDiff = diff;
            closest = s;
          }
        }
        setCurrentFontSize(`${closest}px`);
      }

      let isB = false;
      try { isB = document.queryCommandState('bold'); } catch { /* ignore */ }
      const fw = computed.fontWeight;
      setIsBoldActive(Boolean(isB || fw === 'bold' || parseInt(fw, 10) >= 600));

      let isI = false;
      try { isI = document.queryCommandState('italic'); } catch { /* ignore */ }
      setIsItalicActive(Boolean(isI || computed.fontStyle === 'italic'));

      let isU = false;
      try { isU = document.queryCommandState('underline'); } catch { /* ignore */ }
      setIsUnderlineActive(Boolean(isU || (computed.textDecoration && computed.textDecoration.includes('underline'))));

      let isS = false;
      try { isS = document.queryCommandState('strikeThrough'); } catch { /* ignore */ }
      setIsStrikeActive(Boolean(isS || (computed.textDecoration && computed.textDecoration.includes('line-through'))));

      setActiveAlignment(computed.textAlign || 'left');

      let block = 'p';
      let curr = node;
      while (curr && curr !== editorRef.current) {
        const tag = curr.tagName.toLowerCase();
        if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'p'].includes(tag)) {
          block = tag;
          break;
        }
        curr = curr.parentNode;
      }
      setActiveHeading(block);
    } catch { /* ignore */ }
  }, [isHtmlMode]);

  const saveSelection = () => {
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
          savedSelectionRef.current = range.cloneRange();
          updateActiveFormatting();
        }
      }
    } catch { /* ignore */ }
  };

  const restoreSelection = () => {
    try {
      if (savedSelectionRef.current && editorRef.current) {
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(savedSelectionRef.current);
        }
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const handleDocSelectionChange = () => {
      if (editorRef.current && !isHtmlMode) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          if (editorRef.current.contains(range.commonAncestorContainer)) {
            savedSelectionRef.current = range.cloneRange();
            updateActiveFormatting();
          }
        }
      }
    };
    document.addEventListener('selectionchange', handleDocSelectionChange);
    return () => document.removeEventListener('selectionchange', handleDocSelectionChange);
  }, [isHtmlMode, updateActiveFormatting]);

  const execEditorCommand = (command, cmdValue = null) => {
    if (isHtmlMode) return;
    if (editorRef.current) editorRef.current.focus();
    restoreSelection();
    document.execCommand(command, false, cmdValue);
    saveSelection();
    emitChange();
  };

  const applyFormatBlock = (tagName) => {
    if (isHtmlMode) return;
    if (editorRef.current) editorRef.current.focus();
    restoreSelection();
    let success = false;
    try {
      success = document.execCommand('formatBlock', false, tagName);
    } catch { /* ignore */ }
    if (!success) {
      try {
        document.execCommand('formatBlock', false, tagName.startsWith('<') ? tagName : `<${tagName}>`);
      } catch { /* ignore */ }
    }
    saveSelection();
    emitChange();
  };

  const applyFontSize = (sizeVal) => {
    if (isHtmlMode) return;
    if (editorRef.current) editorRef.current.focus();
    restoreSelection();
    const pxSize = sizeVal.endsWith('px') ? sizeVal : `${sizeVal}px`;
    setCurrentFontSize(pxSize);
    document.execCommand('fontSize', false, '7');
    if (editorRef.current) {
      const fontTags = editorRef.current.querySelectorAll('font[size="7"]');
      fontTags.forEach((font) => {
        const span = document.createElement('span');
        span.style.fontSize = pxSize;
        span.innerHTML = font.innerHTML;
        font.parentNode.replaceChild(span, font);
      });
      emitChange();
    }
    saveSelection();
    updateActiveFormatting();
  };

  const applyFontFamily = (fontFamily) => {
    if (isHtmlMode) return;
    if (editorRef.current) editorRef.current.focus();
    restoreSelection();
    document.execCommand('fontName', false, fontFamily);
    if (editorRef.current) {
      const fontTags = editorRef.current.querySelectorAll('font[face]');
      fontTags.forEach((font) => {
        const span = document.createElement('span');
        span.style.fontFamily = fontFamily;
        span.innerHTML = font.innerHTML;
        font.parentNode.replaceChild(span, font);
      });
      emitChange();
    }
    setCurrentFontFamily(fontFamily);
    saveSelection();
    updateActiveFormatting();
  };

  const handlePaste = (e) => {
    const clipboardHtml = e.clipboardData ? e.clipboardData.getData('text/html') : '';
    if (clipboardHtml) {
      e.preventDefault();
      const cleaned = cleanPastedHtml(clipboardHtml);
      if (cleaned) {
        document.execCommand('insertHTML', false, cleaned);
        emitChange();
        saveSelection();
      }
      return;
    }

    const plainText = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
    if (plainText && plainText.includes('\n')) {
      e.preventDefault();
      const htmlFromPlain = plainTextToHtml(plainText);
      document.execCommand('insertHTML', false, htmlFromPlain);
      emitChange();
      saveSelection();
      return;
    }

    setTimeout(() => {
      emitChange();
      saveSelection();
    }, 10);
  };

  const handleInsertLink = () => {
    restoreSelection();
    const url = window.prompt('Enter the link URL:');
    if (url) execEditorCommand('createLink', url);
  };

  const handleInsertTable = () => {
    const tableHtml = `
      <table class="product-desc-table" style="width:100%; border-collapse:collapse; margin:16px 0;">
        <thead><tr><th>Header 1</th><th>Header 2</th></tr></thead>
        <tbody><tr><td>Detail 1</td><td>Value 1</td></tr><tr><td>Detail 2</td><td>Value 2</td></tr></tbody>
      </table><p><br></p>`;
    execEditorCommand('insertHTML', tableHtml);
  };

  const handleCleanFormatting = () => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = cleanPastedHtml(editorRef.current.innerHTML);
    emitChange();
  };

  return (
    <div style={{ width: '100%' }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .pd-ribbon-btn {
          height: 28px;
          min-width: 28px;
          padding: 0 7px;
          border: 1px solid transparent;
          border-radius: 4px;
          background: transparent;
          color: #344054;
          font-size: 12px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .pd-ribbon-btn:hover {
          background-color: #E4E7EC;
          border-color: #D0D5DD;
        }
        .pd-ribbon-select {
          height: 28px;
          padding: 0 6px;
          border: 1px solid #D0D5DD;
          border-radius: 4px;
          background-color: #ffffff;
          color: #101828;
          font-size: 12px;
          cursor: pointer;
        }
        .pd-style-pill {
          height: 28px;
          padding: 0 9px;
          border: 1px solid #D0D5DD;
          border-radius: 4px;
          background: #ffffff;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .pd-style-pill:hover {
          background-color: #F2FFD6;
          border-color: #0A6738;
        }
      `}} />

      {/* Ribbon Toolbar */}
      <div style={{
        backgroundColor: '#F3F4F6',
        border: '1px solid #D0D5DD',
        borderBottom: 'none',
        borderRadius: '8px 8px 0 0',
        padding: '8px 10px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        alignItems: 'center'
      }}>
        {!isHtmlMode && (
          <>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { execEditorCommand('undo'); updateActiveFormatting(); }} title="Undo">↶</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { execEditorCommand('redo'); updateActiveFormatting(); }} title="Redo">↷</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={handleCleanFormatting} title="Clean Pasted Word/HTML Formatting">🧹 Clean</button>

            <span style={{ width: '1px', height: '20px', backgroundColor: '#D0D5DD', margin: '0 2px' }} />

            <select value={currentFontFamily} onMouseDown={saveSelection} onChange={(e) => applyFontFamily(e.target.value)} className="pd-ribbon-select" title="Font Family">
              <option value="Poppins">Poppins</option>
              <option value="Inter">Inter</option>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier New</option>
              <option value="Times New Roman">Times New Roman</option>
            </select>

            <select value={currentFontSize} onMouseDown={saveSelection} onChange={(e) => applyFontSize(e.target.value)} className="pd-ribbon-select" title="Font Size">
              {SUPPORTED_SIZES.map((s) => (
                <option key={s} value={`${s}px`}>{s}px</option>
              ))}
            </select>

            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('bold')} title="Bold" style={{ fontWeight: 700, backgroundColor: isBoldActive ? '#D0D5DD' : 'transparent' }}>B</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('italic')} title="Italic" style={{ fontStyle: 'italic', backgroundColor: isItalicActive ? '#D0D5DD' : 'transparent' }}>I</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('underline')} title="Underline" style={{ textDecoration: 'underline', backgroundColor: isUnderlineActive ? '#D0D5DD' : 'transparent' }}>U</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('strikeThrough')} title="Strikethrough" style={{ textDecoration: 'line-through', backgroundColor: isStrikeActive ? '#D0D5DD' : 'transparent' }}>ab</button>

            <button
              type="button"
              className="pd-ribbon-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execEditorCommand('foreColor', '#0A6738')}
              title="Apply Yogi's Green (#0A6738)"
              style={{ color: '#0A6738', fontWeight: 700, border: '1px solid #C6E2D1', backgroundColor: '#F2FFD6' }}
            >
              A
            </button>
            <input
              type="color"
              defaultValue="#0A6738"
              onMouseDown={saveSelection}
              onInput={(e) => execEditorCommand('foreColor', e.target.value)}
              style={{ width: '24px', height: '24px', padding: 0, border: '1px solid #D0D5DD', borderRadius: '4px', cursor: 'pointer', backgroundColor: 'transparent' }}
              title="Text Color"
            />
            <button
              type="button"
              className="pd-ribbon-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => execEditorCommand('foreColor', '#4A4A4A')}
              title="Reset Text Color"
              style={{ fontSize: '10px', color: '#667085' }}
            >
              Reset
            </button>

            <span style={{ width: '1px', height: '20px', backgroundColor: '#D0D5DD', margin: '0 2px' }} />

            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('insertUnorderedList')} title="Bullet List">• List</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => execEditorCommand('insertOrderedList')} title="Numbered List">1. List</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { execEditorCommand('justifyLeft'); setActiveAlignment('left'); }} title="Align Left" style={{ backgroundColor: activeAlignment === 'left' ? '#D0D5DD' : 'transparent' }}>Left</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { execEditorCommand('justifyCenter'); setActiveAlignment('center'); }} title="Center" style={{ backgroundColor: activeAlignment === 'center' ? '#D0D5DD' : 'transparent' }}>Center</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { execEditorCommand('justifyFull'); setActiveAlignment('justify'); }} title="Justify" style={{ backgroundColor: activeAlignment === 'justify' ? '#D0D5DD' : 'transparent' }}>Justify</button>

            <span style={{ width: '1px', height: '20px', backgroundColor: '#D0D5DD', margin: '0 2px' }} />

            {[
              { tag: 'p', label: 'Normal', color: '#333' },
              { tag: 'h1', label: 'H1', color: '#0A6738' },
              { tag: 'h2', label: 'H2', color: '#0A6738' },
              { tag: 'h3', label: 'H3', color: '#0A6738' },
              { tag: 'h4', label: 'H4', color: '#0A6738' },
              { tag: 'blockquote', label: 'Quote', color: '#0A6738' }
            ].map((s) => (
              <button
                key={s.tag}
                type="button"
                className="pd-style-pill"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { applyFormatBlock(s.tag); setActiveHeading(s.tag); }}
                style={{
                  color: s.color,
                  backgroundColor: activeHeading === s.tag ? '#E4E7EC' : '#ffffff',
                  borderColor: activeHeading === s.tag ? '#0A6738' : '#D0D5DD'
                }}
              >
                {s.label}
              </button>
            ))}

            <button type="button" className="pd-ribbon-btn" onMouseDown={saveSelection} onClick={handleInsertLink} title="Insert Link" style={{ color: '#0288d1' }}>🔗 Link</button>
            <button type="button" className="pd-ribbon-btn" onMouseDown={saveSelection} onClick={handleInsertTable} title="Insert Table">⊞ Table</button>
          </>
        )}

        <button
          type="button"
          className="pd-style-pill"
          onClick={() => setIsHtmlMode((prev) => !prev)}
          style={{
            marginLeft: 'auto',
            backgroundColor: isHtmlMode ? '#0A6738' : '#ffffff',
            color: isHtmlMode ? '#ffffff' : '#344054',
            borderColor: '#0A6738'
          }}
          title="Toggle HTML Source"
        >
          {isHtmlMode ? 'Visual Editor' : '</> HTML'}
        </button>
      </div>

      {/* Editable Content Area */}
      {!isHtmlMode ? (
        <div
          ref={editorRef}
          contentEditable
          className="product-desc-editor-content"
          onInput={emitChange}
          onPaste={handlePaste}
          onSelect={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          style={{
            minHeight: '240px',
            maxHeight: '420px',
            overflowY: 'auto',
            border: '1px solid #D0D5DD',
            borderRadius: '0 0 8px 8px',
            padding: '16px 18px',
            backgroundColor: '#ffffff',
            outline: 'none',
            fontFamily: 'Poppins, sans-serif',
            fontSize: '14px',
            lineHeight: '1.7',
            color: '#4A4A4A',
            boxSizing: 'border-box'
          }}
        />
      ) : (
        <textarea
          value={value || ''}
          onChange={(e) => onChange && onChange(e.target.value)}
          style={{
            width: '100%',
            minHeight: '240px',
            maxHeight: '420px',
            border: '1px solid #D0D5DD',
            borderRadius: '0 0 8px 8px',
            padding: '14px',
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#101828',
            backgroundColor: '#F9FAFB',
            boxSizing: 'border-box'
          }}
        />
      )}
    </div>
  );
};

export default RichTextEditor;
