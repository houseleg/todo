/**
 * DOMUtils.js
 * DOM操作関連のユーティリティ関数
 */

/**
 * 要素を作成
 * @param {string} tag - タグ名
 * @param {string|string[]} classes - クラス名（文字列または配列）
 * @param {Object} attributes - 属性オブジェクト
 * @returns {HTMLElement} 作成された要素
 */
export function createElement(tag, classes = '', attributes = {}) {
    const element = document.createElement(tag);

    // クラスを追加
    if (classes) {
        if (Array.isArray(classes)) {
            element.classList.add(...classes.filter(c => c));
        } else if (typeof classes === 'string' && classes.trim()) {
            element.classList.add(...classes.split(' ').filter(c => c));
        }
    }

    // 属性を設定
    Object.keys(attributes).forEach(key => {
        if (key === 'dataset') {
            // data-* 属性
            Object.keys(attributes.dataset).forEach(dataKey => {
                element.dataset[dataKey] = attributes.dataset[dataKey];
            });
        } else if (key === 'style' && typeof attributes.style === 'object') {
            // スタイルオブジェクト
            Object.keys(attributes.style).forEach(styleKey => {
                element.style[styleKey] = attributes.style[styleKey];
            });
        } else {
            element.setAttribute(key, attributes[key]);
        }
    });

    return element;
}

/**
 * テキストをサニタイズ（XSS対策）
 * @param {string} text - テキスト
 * @returns {string} サニタイズされたテキスト
 */
export function sanitizeText(text) {
    if (!text) return '';

    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * HTMLをサニタイズ（基本的なタグのみ許可）
 * @param {string} html - HTML文字列
 * @returns {string} サニタイズされたHTML
 */
export function sanitizeHTML(html) {
    if (!html) return '';

    const allowedTags = ['b', 'i', 'em', 'strong', 'br', 'p'];
    const div = document.createElement('div');
    div.innerHTML = html;

    // 許可されていないタグを削除
    const allElements = div.querySelectorAll('*');
    allElements.forEach(element => {
        if (!allowedTags.includes(element.tagName.toLowerCase())) {
            element.replaceWith(...element.childNodes);
        }
    });

    return div.innerHTML;
}

/**
 * クラスをトグル
 * @param {HTMLElement} element - 要素
 * @param {string} className - クラス名
 */
export function toggleClass(element, className) {
    if (element && className) {
        element.classList.toggle(className);
    }
}

/**
 * クラスを追加
 * @param {HTMLElement} element - 要素
 * @param {string|string[]} classes - クラス名
 */
export function addClass(element, classes) {
    if (!element) return;

    if (Array.isArray(classes)) {
        element.classList.add(...classes.filter(c => c));
    } else if (typeof classes === 'string') {
        element.classList.add(...classes.split(' ').filter(c => c));
    }
}

/**
 * クラスを削除
 * @param {HTMLElement} element - 要素
 * @param {string|string[]} classes - クラス名
 */
export function removeClass(element, classes) {
    if (!element) return;

    if (Array.isArray(classes)) {
        element.classList.remove(...classes.filter(c => c));
    } else if (typeof classes === 'string') {
        element.classList.remove(...classes.split(' ').filter(c => c));
    }
}

/**
 * 要素を表示
 * @param {HTMLElement} element - 要素
 * @param {string} display - displayプロパティの値（デフォルト: 'block'）
 */
export function show(element, display = 'block') {
    if (element) {
        element.style.display = display;
    }
}

/**
 * 要素を非表示
 * @param {HTMLElement} element - 要素
 */
export function hide(element) {
    if (element) {
        element.style.display = 'none';
    }
}

/**
 * 要素の表示/非表示をトグル
 * @param {HTMLElement} element - 要素
 * @param {string} display - displayプロパティの値（デフォルト: 'block'）
 */
export function toggle(element, display = 'block') {
    if (!element) return;

    if (element.style.display === 'none') {
        show(element, display);
    } else {
        hide(element);
    }
}

/**
 * 要素を空にする
 * @param {HTMLElement} element - 要素
 */
export function empty(element) {
    if (element) {
        while (element.firstChild) {
            element.removeChild(element.firstChild);
        }
    }
}

/**
 * イベントデリゲーション
 * @param {HTMLElement} parent - 親要素
 * @param {string} selector - セレクタ
 * @param {string} eventType - イベントタイプ
 * @param {Function} handler - ハンドラー関数
 */
export function delegate(parent, selector, eventType, handler) {
    parent.addEventListener(eventType, (event) => {
        const target = event.target.closest(selector);
        if (target) {
            handler.call(target, event);
        }
    });
}

/**
 * フォームデータをオブジェクトに変換
 * @param {HTMLFormElement} form - フォーム要素
 * @returns {Object} フォームデータオブジェクト
 */
export function formToObject(form) {
    const formData = new FormData(form);
    const obj = {};

    for (const [key, value] of formData.entries()) {
        obj[key] = value;
    }

    return obj;
}

/**
 * オブジェクトをフォームに設定
 * @param {HTMLFormElement} form - フォーム要素
 * @param {Object} data - データオブジェクト
 */
export function objectToForm(form, data) {
    Object.keys(data).forEach(key => {
        const input = form.elements[key];
        if (input) {
            if (input.type === 'checkbox') {
                input.checked = !!data[key];
            } else if (input.type === 'radio') {
                const radio = form.querySelector(`input[name="${key}"][value="${data[key]}"]`);
                if (radio) radio.checked = true;
            } else {
                input.value = data[key] !== null && data[key] !== undefined ? data[key] : '';
            }
        }
    });
}

/**
 * スムーズスクロール
 * @param {HTMLElement} element - スクロール先の要素
 * @param {number} offset - オフセット（デフォルト: 0）
 */
export function scrollToElement(element, offset = 0) {
    if (!element) return;

    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - offset;

    window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
    });
}

/**
 * デバウンス関数
 * @param {Function} func - 実行する関数
 * @param {number} wait - 待機時間（ミリ秒）
 * @returns {Function} デバウンスされた関数
 */
export function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * スロットル関数
 * @param {Function} func - 実行する関数
 * @param {number} limit - 実行間隔（ミリ秒）
 * @returns {Function} スロットルされた関数
 */
export function throttle(func, limit = 300) {
    let inThrottle;
    return function executedFunction(...args) {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * 要素が表示されているかチェック
 * @param {HTMLElement} element - 要素
 * @returns {boolean} 表示されているかどうか
 */
export function isVisible(element) {
    if (!element) return false;
    return element.offsetWidth > 0 || element.offsetHeight > 0;
}

/**
 * クリップボードにコピー
 * @param {string} text - コピーするテキスト
 * @returns {Promise<boolean>} 成功したかどうか
 */
export async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        console.error('Failed to copy to clipboard:', error);
        return false;
    }
}
