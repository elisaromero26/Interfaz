// ============================================================
// SYSTEM & PRESETS
// ============================================================
let currentPreset = 'none';

function loadPreset(name) {
    currentPreset = name;
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    
    const btn = Array.from(document.querySelectorAll('.preset-btn')).find(b => b.textContent.trim() === name);
    if (btn) btn.classList.add('active');

    const customPanel = document.getElementById('panel-custom');
    customPanel.style.display = 'flex';

    // Switch to Body Tab Automatically
    switchWsTab(document.querySelector('.ws-tab:nth-child(3)'), 'ws-body');

    if (name === 'none') {
        document.querySelector('input[value="none"]').checked = true;
        updateBodyVisibility('none');
    } 
    else if (name === 'form-data') {
        document.querySelector('input[value="form-data"]').checked = true;
        updateBodyVisibility('form-data');
        
        // No pre-filled data, just add one empty row for convenience
        const tbody = document.querySelector('#form-table tbody');
        if (tbody.children.length === 0) {
            addKvRow('form-table', true);
        }
    }
    else if (name === 'json') {
        document.querySelector('input[value="raw"]').checked = true;
        updateBodyVisibility('raw');
        
        const jsonEditor = document.getElementById('ws-body-json');
        if (!jsonEditor.value) {
            jsonEditor.value = "";
        }
    }
    else if (name === 'reportes') {
        document.getElementById('url').value = 'http://localhost:5005/reportes';
        document.querySelector('input[value="form-data"]').checked = true;
        updateBodyVisibility('form-data');
        
        const tbody = document.querySelector('#form-table tbody');
        tbody.innerHTML = '';
        
        addKvRowWithData('form-table', 'tech_id', 'text', '1');
        addKvRowWithData('form-table', 'months', 'text', '[1,2,3]');
        addKvRowWithData('form-table', 'year', 'text', '2026');
        addKvRowWithData('form-table', 'id_proyecto', 'text', '2');
        addKvRowWithData('form-table', 'images', 'file', '');
        addKvRowWithData('form-table', 'desc', 'text', '["Recorrido por las Instalacione","Continuidad de talle","Inicio de procesos"]');
    }
}

// ============================================================
// WORKSPACE NAVIGATION
// ============================================================
function switchWsTab(el, targetId) {
    if (!el) return;
    document.querySelectorAll('.ws-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('#panel-custom .config-section').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
    document.getElementById(targetId).classList.add('active');
}

function updateBodyVisibility(type) {
    document.getElementById('ws-body-form').style.display = type === 'form-data' ? 'block' : 'none';
    document.getElementById('ws-body-raw').style.display = type === 'raw' ? 'block' : 'none';
}

// ============================================================
// KV TABLE LOGIC (POSTMAN STYLE)
// ============================================================
function addKvRow(tableId, hasType = true) {
    const tbody = document.querySelector(`#${tableId} tbody`);
    const row = document.createElement('tr');
    row.className = 'kv-row';
    
    let html = `
        <td class="kv-cell">
            <div class="kv-cell-key">
                <div class="kv-checkbox"></div>
                <input type="text" class="kv-input key" placeholder="Key">
            </div>
        </td>
    `;
    
    if (tableId === 'form-table') {
        html += `
            <td class="kv-cell">
                <select class="kv-type-select" onchange="handleTypeChange(this)">
                    <option value="text">Text</option>
                    <option value="file">File</option>
                </select>
            </td>
        `;
    }
    
    html += `
        <td class="kv-cell value-cell">
            <input type="text" class="kv-input value" placeholder="Value">
        </td>
        <td class="kv-cell" style="text-align:center;">
            <button class="btn-icon" onclick="this.closest('tr').remove()">✕</button>
        </td>
    `;
    
    row.innerHTML = html;
    tbody.appendChild(row);
}

function addKvRowWithData(tableId, key, type, value) {
    const tbody = document.querySelector(`#${tableId} tbody`);
    const row = document.createElement('tr');
    row.className = 'kv-row';
    
    let html = `
        <td class="kv-cell">
            <div class="kv-cell-key">
                <div class="kv-checkbox"></div>
                <input type="text" class="kv-input key" value="${key}">
            </div>
        </td>
    `;
    
    if (tableId === 'form-table') {
        html += `
            <td class="kv-cell">
                <select class="kv-type-select" onchange="handleTypeChange(this)">
                    <option value="text" ${type === 'text' ? 'selected' : ''}>Text</option>
                    <option value="file" ${type === 'file' ? 'selected' : ''}>File</option>
                </select>
            </td>
        `;
    }
    
    html += `
        <td class="kv-cell value-cell">
            ${type === 'file' ? '<input type="file" class="kv-input value" multiple>' : `<input type="text" class="kv-input value" value='${value}'>`}
        </td>
        <td class="kv-cell" style="text-align:center;">
            <button class="btn-icon" onclick="this.closest('tr').remove()">✕</button>
        </td>
    `;
    
    row.innerHTML = html;
    tbody.appendChild(row);
}

function handleTypeChange(select) {
    const valueCell = select.closest('tr').querySelector('.value-cell');
    if (select.value === 'file') {
        valueCell.innerHTML = '<input type="file" class="kv-input value" multiple>';
    } else {
        valueCell.innerHTML = '<input type="text" class="kv-input value" placeholder="Value">';
    }
}

function getTableData(tableId) {
    const rows = document.querySelectorAll(`#${tableId} tbody tr`);
    const data = [];
    rows.forEach(row => {
        const key = row.querySelector('.key').value.trim();
        const type = row.querySelector('.kv-type-select')?.value || 'text';
        const valInput = row.querySelector('.value');
        if (key) {
            data.push({ key, type, value: type === 'file' ? valInput.files : valInput.value });
        }
    });
    return data;
}

// ============================================================
// CORE SEND LOGIC
// ============================================================
// ============================================================
// CORE SEND LOGIC
// ============================================================
async function handleSend() {
    const methodEl = document.getElementById('method');
    const method = methodEl.value;
    let urlStr = document.getElementById('url').value.trim();
    if (!urlStr) { showNotify('Ingresa una URL', 'error'); return; }

    const loader = document.getElementById('loader'), btnText = document.getElementById('btn-text'), sendBtn = document.getElementById('sendBtn');
    const responseBodyEl = document.getElementById('response-body'), statusEl = document.getElementById('status-code');
    const timeEl = document.getElementById('response-time'), downloadSection = document.getElementById('download-section');

    loader.style.display = 'block'; btnText.style.display = 'none'; sendBtn.disabled = true;
    if (downloadSection) downloadSection.style.display = 'none';

    const startTime = Date.now();

    try {
        let body = null;
        let headers = new Headers();
        let url = new URL(urlStr.startsWith('http') ? urlStr : `http://${urlStr}`);

        const params = getTableData('params-table');
        params.forEach(p => url.searchParams.append(p.key, p.value));

        const headerData = getTableData('headers-table');
        headerData.forEach(h => headers.set(h.key, h.value));

        const bodyType = document.querySelector('input[name="ws-body-type"]:checked').value;
        if (bodyType === 'raw') {
            body = document.getElementById('ws-body-json').value;
            headers.set('Content-Type', 'application/json');
        } else if (bodyType === 'form-data') {
            const fd = new FormData();
            const formData = getTableData('form-table');
            formData.forEach(f => {
                if (f.type === 'file') {
                    if (f.value.length > 0) {
                        Array.from(f.value).forEach(file => fd.append(f.key, file));
                    }
                } else {
                    fd.append(f.key, f.value);
                }
            });
            body = fd;
        }

        const response = await fetch(url.toString(), { 
            method, 
            headers, 
            body: (method === 'GET' || method === 'HEAD') ? null : body 
        });
        const duration = Date.now() - startTime;

        statusEl.textContent = `${response.status} ${response.statusText}`;
        statusEl.className = `status-badge-compact ${response.ok ? 'status-success' : 'status-error'}`;
        timeEl.textContent = `${duration}ms`;

        const contentType = response.headers.get('content-type') || '';
        const data = contentType.includes('application/json') ? await response.json() : await response.text();
        
        // Render response in pre for mono font and proper formatting
        const formattedData = typeof data === 'object' ? JSON.stringify(data, null, 4) : data;
        responseBodyEl.innerHTML = `<pre>${formattedData}</pre>`;

        if (data.download_links?.length > 0) {
            const container = document.getElementById('download-links');
            if (container) {
                container.innerHTML = '';
                data.download_links.forEach((link, i) => {
                    const a = document.createElement('a'); a.href = link; a.textContent = `⬇ Descargar ${data.files?.[i] || 'Archivo'}`;
                    a.target = '_blank'; a.style.cssText = 'display:block; background:#10b981; color:white; padding:0.6rem; border-radius:8px; text-decoration:none; font-weight:700; margin-bottom:0.5rem;';
                    container.appendChild(a);
                });
                if (downloadSection) downloadSection.style.display = 'flex';
            }
        }
    } catch (err) {
        statusEl.textContent = 'ERROR'; statusEl.className = 'status-badge-compact status-error';
        responseBodyEl.innerHTML = `<div style="color:var(--method-delete); font-weight:600;">❌ Error: ${err.message}</div>`;
    } finally {
        loader.style.display = 'none'; btnText.style.display = 'block'; sendBtn.disabled = false;
    }
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('url');
    const methodSelect = document.getElementById('method');
    const urlIcon = document.getElementById('url-status-icon');

    document.getElementById('sendBtn').addEventListener('click', handleSend);
    
    document.querySelectorAll('input[name="ws-body-type"]').forEach(r => {
        r.addEventListener('change', e => updateBodyVisibility(e.target.value));
    });

    urlInput.addEventListener('input', () => {
        const val = urlInput.value.toLowerCase();
        if (val.startsWith('https://')) {
            urlIcon.classList.add('secure');
        } else {
            urlIcon.classList.remove('secure');
        }
    });

    methodSelect.addEventListener('change', () => {
        const method = methodSelect.value;
        const colorVar = `--method-${method.toLowerCase()}`;
        methodSelect.style.color = `var(${colorVar})`;
    });

    // Initial sync
    const colorVar = `--method-${methodSelect.value.toLowerCase()}`;
    methodSelect.style.color = `var(${colorVar})`;

    loadPreset('none');
});

function showNotify(msg, type) {
    const s = document.getElementById('status-code');
    s.textContent = msg; s.className = `status-badge-compact status-${type}`;
}

window.switchWsTab = switchWsTab;
window.addKvRow = addKvRow;
window.handleTypeChange = handleTypeChange;
window.loadPreset = loadPreset;

