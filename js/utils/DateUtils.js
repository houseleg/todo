/**
 * DateUtils.js
 * 日付関連のユーティリティ関数
 */

/**
 * 日付を日本語形式でフォーマット
 * @param {string|Date} date - 日付
 * @param {string} format - フォーマット種類 ('full', 'short', 'relative')
 * @returns {string} フォーマットされた日付文字列
 */
export function formatDate(date, format = 'full') {
    if (!date) return '';

    const dateObj = typeof date === 'string' ? new Date(date) : date;

    if (!(dateObj instanceof Date) || isNaN(dateObj)) {
        return '';
    }

    const formatter = new Intl.DateTimeFormat('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    switch (format) {
        case 'full':
            return formatter.format(dateObj);

        case 'short':
            const shortFormatter = new Intl.DateTimeFormat('ja-JP', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
            return shortFormatter.format(dateObj);

        case 'relative':
            return getRelativeDate(dateObj);

        default:
            return formatter.format(dateObj);
    }
}

/**
 * 相対日付を取得（例: 今日、明日、3日後）
 * @param {Date} date - 日付
 * @returns {string} 相対日付文字列
 */
export function getRelativeDate(date) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const diffTime = targetDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        return '今日';
    } else if (diffDays === 1) {
        return '明日';
    } else if (diffDays === -1) {
        return '昨日';
    } else if (diffDays > 1 && diffDays <= 7) {
        return `${diffDays}日後`;
    } else if (diffDays < -1 && diffDays >= -7) {
        return `${Math.abs(diffDays)}日前`;
    } else {
        return formatDate(date, 'short');
    }
}

/**
 * タスクが期限切れかどうか
 * @param {string|Date} dueDate - 期限日
 * @returns {boolean} 期限切れかどうか
 */
export function isOverdue(dueDate) {
    if (!dueDate) return false;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    return due < now;
}

/**
 * タスクの期限が今日かどうか
 * @param {string|Date} dueDate - 期限日
 * @returns {boolean} 期限が今日かどうか
 */
export function isDueToday(dueDate) {
    if (!dueDate) return false;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    return due.getTime() === now.getTime();
}

/**
 * 期限までの日数を計算
 * @param {string|Date} dueDate - 期限日
 * @returns {number} 期限までの日数（負の値は期限切れ）
 */
export function getDaysUntilDue(dueDate) {
    if (!dueDate) return null;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * 期限ステータスを取得
 * @param {string|Date} dueDate - 期限日
 * @returns {string} ステータス ('overdue', 'today', 'upcoming', 'none')
 */
export function getDueDateStatus(dueDate) {
    if (!dueDate) return 'none';

    if (isOverdue(dueDate)) {
        return 'overdue';
    } else if (isDueToday(dueDate)) {
        return 'today';
    } else {
        return 'upcoming';
    }
}

/**
 * 期限ラベルを取得
 * @param {string|Date} dueDate - 期限日
 * @returns {string} ラベル
 */
export function getDueDateLabel(dueDate) {
    if (!dueDate) return '';

    const status = getDueDateStatus(dueDate);

    switch (status) {
        case 'overdue':
            return '期限切れ';
        case 'today':
            return '今日まで';
        case 'upcoming':
            const days = getDaysUntilDue(dueDate);
            if (days === 1) {
                return '明日まで';
            } else if (days <= 7) {
                return `${days}日後`;
            } else {
                return formatDate(dueDate, 'short');
            }
        default:
            return '';
    }
}

/**
 * 日付文字列をISO 8601形式に変換
 * @param {string} dateString - 日付文字列（YYYY-MM-DD）
 * @returns {string} ISO 8601形式の日付文字列
 */
export function toISODateString(dateString) {
    if (!dateString) return null;

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;

    return date.toISOString().split('T')[0];
}

/**
 * 現在の日付をYYYY-MM-DD形式で取得
 * @returns {string} YYYY-MM-DD形式の日付文字列
 */
export function getTodayString() {
    const now = new Date();
    return now.toISOString().split('T')[0];
}
