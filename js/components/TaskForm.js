/**
 * TaskForm.js
 * タスクフォームコンポーネント（モーダル）
 */

import { Task } from '../models/Task.js';
import StorageService from '../services/StorageService.js';
import * as DOMUtils from '../utils/DOMUtils.js';

export class TaskForm {
    constructor() {
        this.modal = document.getElementById('taskFormModal');
        this.form = document.getElementById('taskForm');
        this.modalTitle = document.getElementById('modalTitle');
        this.closeBtn = document.getElementById('closeModalBtn');
        this.cancelBtn = document.getElementById('cancelBtn');
        this.submitBtn = document.getElementById('submitBtn');
        this.categorySuggestionsContainer = document.getElementById('categorySuggestions');

        this.currentTask = null;
        this.mode = 'add'; // 'add' or 'edit'
        this.onSaveCallback = null;

        this.init();
    }

    /**
     * 初期化
     */
    init() {
        // イベントリスナーを設定
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.closeBtn.addEventListener('click', () => this.close());
        this.cancelBtn.addEventListener('click', () => this.close());

        // モーダルオーバーレイクリックで閉じる
        this.modal.querySelector('.modal__overlay').addEventListener('click', () => this.close());

        // ESCキーで閉じる
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && DOMUtils.isVisible(this.modal)) {
                this.close();
            }
        });

        // カテゴリ入力のイベント
        const categoriesInput = document.getElementById('taskCategories');
        categoriesInput.addEventListener('input', DOMUtils.debounce(() => {
            this.updateCategorySuggestions();
        }, 300));

        // フォーム入力のバリデーション
        this.form.querySelectorAll('input, textarea, select').forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
        });
    }

    /**
     * フォームを開く（新規追加）
     */
    openForAdd() {
        this.mode = 'add';
        this.currentTask = null;
        this.modalTitle.textContent = 'タスクを追加';
        this.submitBtn.textContent = '追加';

        this.form.reset();
        this.clearErrors();
        this.updateCategorySuggestions();
        DOMUtils.show(this.modal, 'flex');

        // タイトル入力欄にフォーカス
        setTimeout(() => {
            document.getElementById('taskTitle').focus();
        }, 100);
    }

    /**
     * フォームを開く（編集）
     * @param {Task} task - 編集するタスク
     */
    openForEdit(task) {
        this.mode = 'edit';
        this.currentTask = task;
        this.modalTitle.textContent = 'タスクを編集';
        this.submitBtn.textContent = '更新';

        // フォームにデータを設定
        document.getElementById('taskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate || '';
        document.getElementById('taskCategories').value = task.categories.join(', ');

        this.clearErrors();
        this.updateCategorySuggestions();
        DOMUtils.show(this.modal, 'flex');

        // タイトル入力欄にフォーカス
        setTimeout(() => {
            document.getElementById('taskTitle').focus();
        }, 100);
    }

    /**
     * フォームを閉じる
     */
    close() {
        DOMUtils.hide(this.modal);
        this.form.reset();
        this.clearErrors();
        this.currentTask = null;
    }

    /**
     * フォーム送信処理
     * @param {Event} e - イベント
     */
    handleSubmit(e) {
        e.preventDefault();

        if (!this.validateForm()) {
            return;
        }

        const formData = this.getFormData();
        let task;

        if (this.mode === 'edit' && this.currentTask) {
            // 既存のタスクを更新
            task = this.currentTask;
            task.update(formData);
        } else {
            // 新しいタスクを作成
            task = new Task({
                ...formData,
                id: Task.generateId()
            });
        }

        // バリデーション
        const validation = task.validate();
        if (!validation.valid) {
            this.showErrors(validation.errors);
            return;
        }

        // 保存
        const success = StorageService.saveTask(task);
        if (success) {
            this.close();
            if (this.onSaveCallback) {
                this.onSaveCallback(task);
            }
        } else {
            alert('タスクの保存に失敗しました。');
        }
    }

    /**
     * フォームデータを取得
     * @returns {Object} フォームデータ
     */
    getFormData() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const priority = document.getElementById('taskPriority').value;
        const dueDate = document.getElementById('taskDueDate').value || null;
        const categoriesInput = document.getElementById('taskCategories').value.trim();

        // カテゴリをパース
        const categories = categoriesInput
            ? categoriesInput.split(',').map(c => c.trim()).filter(c => c)
            : [];

        return {
            title,
            description,
            priority,
            dueDate,
            categories
        };
    }

    /**
     * フォーム全体のバリデーション
     * @returns {boolean} 有効かどうか
     */
    validateForm() {
        let isValid = true;

        this.form.querySelectorAll('input, textarea, select').forEach(input => {
            if (!this.validateField(input)) {
                isValid = false;
            }
        });

        return isValid;
    }

    /**
     * 個別フィールドのバリデーション
     * @param {HTMLElement} input - 入力要素
     * @returns {boolean} 有効かどうか
     */
    validateField(input) {
        const value = input.value.trim();
        let errorMessage = '';

        switch (input.id) {
            case 'taskTitle':
                if (!value) {
                    errorMessage = 'タスク名は必須です';
                } else if (value.length > 100) {
                    errorMessage = 'タスク名は100文字以内で入力してください';
                }
                break;

            case 'taskDescription':
                if (value.length > 500) {
                    errorMessage = '説明は500文字以内で入力してください';
                }
                break;

            case 'taskDueDate':
                if (value && !this.isValidDate(value)) {
                    errorMessage = '無効な日付形式です';
                }
                break;
        }

        this.setFieldError(input.id, errorMessage);
        return !errorMessage;
    }

    /**
     * 日付の妥当性チェック
     * @param {string} dateString - 日付文字列
     * @returns {boolean} 有効な日付かどうか
     */
    isValidDate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date);
    }

    /**
     * フィールドエラーを設定
     * @param {string} fieldId - フィールドID
     * @param {string} message - エラーメッセージ
     */
    setFieldError(fieldId, message) {
        const errorElement = document.getElementById(`${fieldId.replace('task', '').toLowerCase()}Error`);
        if (errorElement) {
            errorElement.textContent = message;
        }

        const inputElement = document.getElementById(fieldId);
        if (inputElement) {
            if (message) {
                inputElement.classList.add('input-error');
            } else {
                inputElement.classList.remove('input-error');
            }
        }
    }

    /**
     * エラーメッセージを表示
     * @param {string[]} errors - エラーメッセージの配列
     */
    showErrors(errors) {
        if (errors.length > 0) {
            alert(errors.join('\n'));
        }
    }

    /**
     * すべてのエラーをクリア
     */
    clearErrors() {
        this.form.querySelectorAll('.form-error').forEach(el => {
            el.textContent = '';
        });
        this.form.querySelectorAll('.input-error').forEach(el => {
            el.classList.remove('input-error');
        });
    }

    /**
     * カテゴリ候補を更新
     */
    updateCategorySuggestions() {
        DOMUtils.empty(this.categorySuggestionsContainer);

        const existingCategories = StorageService.getCategories();
        const currentInput = document.getElementById('taskCategories').value.toLowerCase();
        const currentCategories = currentInput
            .split(',')
            .map(c => c.trim())
            .filter(c => c);

        // 既存のカテゴリで未入力のものを候補として表示
        const suggestions = existingCategories.filter(cat => {
            return !currentCategories.some(curr =>
                curr.toLowerCase() === cat.toLowerCase()
            );
        });

        suggestions.forEach(category => {
            const suggestion = DOMUtils.createElement('button', 'category-suggestion', {
                type: 'button'
            });
            suggestion.textContent = category;
            suggestion.addEventListener('click', () => {
                this.addCategory(category);
            });
            this.categorySuggestionsContainer.appendChild(suggestion);
        });
    }

    /**
     * カテゴリを追加
     * @param {string} category - カテゴリ名
     */
    addCategory(category) {
        const input = document.getElementById('taskCategories');
        const current = input.value.trim();

        if (current) {
            const categories = current.split(',').map(c => c.trim()).filter(c => c);
            if (!categories.includes(category)) {
                categories.push(category);
            }
            input.value = categories.join(', ');
        } else {
            input.value = category;
        }

        this.updateCategorySuggestions();
    }

    /**
     * 保存コールバックを設定
     * @param {Function} callback - コールバック関数
     */
    onSave(callback) {
        this.onSaveCallback = callback;
    }
}
