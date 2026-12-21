// ========== ПЛАВАЮЩЕЕ ОКНО КАЛЬКУЛЯТОРА ==========
(function() {
    // 1. Добавляем стили для самого плавающего окна (чтобы оно выглядело корректно)
    const style = document.createElement('style');
    style.textContent = `
        #floatingCalculator {
            position: fixed;
            top: 50px;
            right: 50px;
            width: 450px;
            max-height: 80vh;
            background: #1E1E1E;
            border: 1px solid rgba(33, 150, 243, 0.3);
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.6);
            z-index: 9999;
            display: none;
            font-family: 'JetBrains Mono', monospace;
            color: #ffffff;
            overflow: hidden;
        }
        .calculator-header {
            background: #2A2A2A;
            padding: 10px 15px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: grab;
            border-bottom: 1px solid #3D3D3D;
            user-select: none;
            font-weight: 600;
            font-size: 14px;
        }
        .calculator-header:active { cursor: grabbing; }
        .calculator-header-buttons button {
            background: transparent;
            border: none;
            color: #9CA3AF;
            font-size: 16px;
            cursor: pointer;
            margin-left: 8px;
            padding: 0 4px;
            line-height: 1;
        }
        .calculator-header-buttons button:hover { color: #ffffff; }
        .calculator-body {
            max-height: calc(80vh - 45px);
            overflow-y: auto;
        }
        .calculator-body::-webkit-scrollbar { width: 6px; }
        .calculator-body::-webkit-scrollbar-track { background: #1E1E1E; }
        .calculator-body::-webkit-scrollbar-thumb { background: #3D3D3D; border-radius: 3px; }
    `;
    document.head.appendChild(style);

    // 2. Создаём плавающее окно
    const floatingWindow = document.createElement('div');
    floatingWindow.id = 'floatingCalculator';
    
    floatingWindow.innerHTML = `
        <div class="calculator-header" id="calculatorHeader">
            <span>📊 Калькулятор</span>
            <div class="calculator-header-buttons">
                <button id="minimizeCalculatorBtn" title="Свернуть">─</button>
                <button id="closeCalculatorBtn" title="Закрыть">✕</button>
            </div>
        </div>
        <div class="calculator-body" id="calculatorBody">
            <div class="calculator-content">
                <div style="text-align: center; padding: 20px; color: #9CA3AF;">Загрузка калькулятора...</div>
            </div>
        </div>
    `;
    document.body.appendChild(floatingWindow);
    
    // 3. Загружаем HTML калькулятора с умным парсингом
    (function () {
        const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
        return fetch('calculator.html', { signal: ctrl ? ctrl.signal : undefined })
            .finally(() => { if (timer) clearTimeout(timer); });
    })()
        .then(response => {
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return response.text();
        })
        .then(html => {
            // Используем DOMParser для корректного извлечения стилей и контента
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            // Переносим стили из calculator.html в head основного документа
            const styles = doc.querySelectorAll('style');
            styles.forEach(styleEl => {
                document.head.appendChild(styleEl.cloneNode(true));
            });
            
            // Вставляем основной контейнер калькулятора
            const content = floatingWindow.querySelector('.calculator-content');
            const container = doc.querySelector('.calculator-container');
            
            if (container) {
                content.innerHTML = '';
                content.appendChild(container);
            } else {
                // Фоллбэк, если структура вдруг другая
                content.innerHTML = html;
            }
            
            // Выполняем скрипты из загруженного HTML
            const scripts = doc.querySelectorAll('script');
            scripts.forEach(oldScript => {
                const newScript = document.createElement('script');
                if (oldScript.src) {
                    newScript.src = oldScript.src;
                } else {
                    newScript.textContent = oldScript.textContent;
                }
                document.body.appendChild(newScript);
            });
            
            // Даём скриптам время выполниться и запускаем инициализацию
            setTimeout(() => {
                if (typeof initCalculator === 'function') {
                    initCalculator();
                    console.log('Калькулятор успешно инициализирован');
                } else {
                    console.warn('Функция initCalculator не найдена. Проверьте calculator.html');
                }
            }, 50);
        })
        .catch(err => {
            const isFile = (location.protocol === 'file:');
            floatingWindow.querySelector('.calculator-content').innerHTML =
                '<div style="color: #C62828; padding: 20px; text-align: center;">' +
                'Ошибка загрузки калькулятора' +
                (isFile ? '<br><br><span style="color:#9CA3AF; font-size:12px;">Файл открыт локально (file://).<br>Браузер блокирует загрузку из-за CORS.<br>Используйте локальный сервер (Live Server).</span>' : '') +
                '</div>';
            console.error('Ошибка загрузки калькулятора:', err);
        });
    
    // 4. Логика перетаскивания
    let isDragging = false;
    let dragStartX, dragStartY;
    let windowStartLeft, windowStartTop;
    
    const header = floatingWindow.querySelector('#calculatorHeader');
    
    header.addEventListener('mousedown', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        
        const rect = floatingWindow.getBoundingClientRect();
        windowStartLeft = rect.left;
        windowStartTop = rect.top;
        
        floatingWindow.style.cursor = 'grabbing';
        e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        
        const deltaX = e.clientX - dragStartX;
        const deltaY = e.clientY - dragStartY;
        
        let newLeft = windowStartLeft + deltaX;
        let newTop = windowStartTop + deltaY;
        
        const maxX = window.innerWidth - floatingWindow.offsetWidth;
        const maxY = window.innerHeight - floatingWindow.offsetHeight;
        
        newLeft = Math.max(0, Math.min(newLeft, maxX));
        newTop = Math.max(0, Math.min(newTop, maxY));
        
        floatingWindow.style.left = newLeft + 'px';
        floatingWindow.style.top = newTop + 'px';
        floatingWindow.style.right = 'auto';
        floatingWindow.style.bottom = 'auto';
    });
    
    document.addEventListener('mouseup', () => {
        isDragging = false;
        floatingWindow.style.cursor = '';
    });
    
    // 5. Кнопки управления окном
    const minimizeBtn = floatingWindow.querySelector('#minimizeCalculatorBtn');
    const calculatorBody = floatingWindow.querySelector('#calculatorBody');
    let isMinimized = false;
    
    minimizeBtn.addEventListener('click', () => {
        isMinimized = !isMinimized;
        if (isMinimized) {
            calculatorBody.style.display = 'none';
            minimizeBtn.innerHTML = '□';
            minimizeBtn.title = 'Развернуть';
        } else {
            calculatorBody.style.display = 'block';
            minimizeBtn.innerHTML = '─';
            minimizeBtn.title = 'Свернуть';
        }
    });
    
    const closeBtn = floatingWindow.querySelector('#closeCalculatorBtn');
    closeBtn.addEventListener('click', () => {
        floatingWindow.style.display = 'none';
    });
    
    // 6. Кнопка открытия извне
    const calculatorBtn = document.getElementById('calculatorBtn');
    if (calculatorBtn) {
        calculatorBtn.addEventListener('click', () => {
            floatingWindow.style.display = floatingWindow.style.display === 'block' ? 'none' : 'block';
        });
    }
})();

// ========== ГЛОБАЛЬНЫЙ ЭКСПОРТ ==========
if (typeof window !== 'undefined') {
    window.Calculator = {
        open: () => {
            const win = document.getElementById('floatingCalculator');
            if (win) win.style.display = 'block';
        },
        close: () => {
            const win = document.getElementById('floatingCalculator');
            if (win) win.style.display = 'none';
        },
        toggle: () => {
            const win = document.getElementById('floatingCalculator');
            if (win) win.style.display = win.style.display === 'block' ? 'none' : 'block';
        },
        isOpen: () => {
            const win = document.getElementById('floatingCalculator');
            return win && win.style.display === 'block';
        }
    };
}
