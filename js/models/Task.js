/**
 * Task.js
 * タスクデータモデル
 */

export class Task {
    /**
     * タスクを作成
     * @param {Object} data - タスクデータ
     */
    constructor(data = {}) {
        this.id = data.id || null;
        this.title = data.title || '';
        this.description = data.description || '';
        this.status = data.status || 'incomplete';
        this.priority = data.priority || 'medium';
        this.dueDate = data.dueDate || null;
        this.categories = data.categories || [];
        this.createdAt = data.createdAt || new Date().toISOString();
        this.updatedAt = data.updatedAt || new Date().toISOString();
        this.completedAt = data.completedAt || null;
    }

    /**
     * JSONオブジェクトから Task インスタンスを作成
     * @param {Object} json - JSON データ
     * @returns {Task} Task インスタンス
     */
    static fromJSON(json) {
        return new Task(json);
    }

    /**
     * ユニークIDを生成
     * @returns {string} ユニークID
     */
    static generateId() {
        return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Task インスタンスを JSON オブジェクトに変換
     * @returns {Object} JSON オブジェクト
     */
    toJSON() {
        return {
            id: this.id,
            title: this.title,
            description: this.description,
            status: this.status,
            priority: this.priority,
            dueDate: this.dueDate,
            categories: this.categories,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt,
            completedAt: this.completedAt
        };
    }

    /**
     * タスクのバリデーション
     * @returns {Object} {valid: boolean, errors: string[]}
     */
    validate() {
        const errors = [];

        if (!this.title || this.title.trim() === '') {
            errors.push('タスク名は必須です');
        }

        if (this.title.length > 100) {
            errors.push('タスク名は100文字以内で入力してください');
        }

        if (this.description.length > 500) {
            errors.push('説明は500文字以内で入力してください');
        }

        if (!['incomplete', 'complete'].includes(this.status)) {
            errors.push('無効なステータスです');
        }

        if (!['high', 'medium', 'low'].includes(this.priority)) {
            errors.push('無効な優先度です');
        }

        if (this.dueDate && !this.isValidDate(this.dueDate)) {
            errors.push('無効な日付形式です');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * 日付形式のバリデーション
     * @param {string} dateString - 日付文字列
     * @returns {boolean} 有効な日付かどうか
     */
    isValidDate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date);
    }

    /**
     * タスクが期限切れかどうか
     * @returns {boolean} 期限切れかどうか
     */
    isOverdue() {
        if (!this.dueDate || this.status === 'complete') {
            return false;
        }

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const dueDate = new Date(this.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        return dueDate < now;
    }

    /**
     * タスクの期限が今日かどうか
     * @returns {boolean} 期限が今日かどうか
     */
    isDueToday() {
        if (!this.dueDate || this.status === 'complete') {
            return false;
        }

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const dueDate = new Date(this.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        return dueDate.getTime() === now.getTime();
    }

    /**
     * タスクを完了にする
     */
    complete() {
        this.status = 'complete';
        this.completedAt = new Date().toISOString();
        this.updatedAt = new Date().toISOString();
    }

    /**
     * タスクを未完了にする
     */
    incomplete() {
        this.status = 'incomplete';
        this.completedAt = null;
        this.updatedAt = new Date().toISOString();
    }

    /**
     * タスクを更新
     * @param {Object} updates - 更新データ
     */
    update(updates) {
        Object.keys(updates).forEach(key => {
            if (key !== 'id' && key !== 'createdAt' && this.hasOwnProperty(key)) {
                this[key] = updates[key];
            }
        });
        this.updatedAt = new Date().toISOString();
    }
}
