/**
 * app.js
 * TODOアプリケーションのエントリーポイント
 */

import { TaskForm } from './components/TaskForm.js';
import { TaskList } from './components/TaskList.js';
import { TaskFilter } from './components/TaskFilter.js';
import StorageService from './services/StorageService.js';

class TodoApp {
    constructor() {
        this.taskForm = null;
        this.taskList = null;
        this.taskFilter = null;
        this.deleteConfirmModal = null;
        this.pendingDeleteTaskId = null;

        this.init();
    }

    /**
     * アプリケーションの初期化
     */
    init() {
        // DOM読み込み完了後に初期化
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setup());
        } else {
            this.setup();
        }
    }

    /**
     * セットアップ
     */
    setup() {
        // コンポーネントを初期化
        this.taskForm = new TaskForm();
        this.taskList = new TaskList();
        this.taskFilter = new TaskFilter();

        // イベントリスナーを設定
        this.setupEventListeners();

        // コンポーネント間の連携を設定
        this.setupComponentInteractions();

        // 初期表示
        this.taskList.refresh();
        this.taskFilter.refresh();

        console.log('TODOアプリを起動しました');
    }

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // タスク追加ボタン
        const addTaskBtn = document.getElementById('addTaskBtn');
        if (addTaskBtn) {
            addTaskBtn.addEventListener('click', () => {
                this.taskForm.openForAdd();
            });
        }

        // 削除確認モーダル
        this.deleteConfirmModal = document.getElementById('deleteConfirmModal');
        const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
        const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

        if (cancelDeleteBtn) {
            cancelDeleteBtn.addEventListener('click', () => {
                this.closeDeleteConfirmModal();
            });
        }

        if (confirmDeleteBtn) {
            confirmDeleteBtn.addEventListener('click', () => {
                this.confirmDelete();
            });
        }

        // モーダルオーバーレイクリックで閉じる
        if (this.deleteConfirmModal) {
            this.deleteConfirmModal.querySelector('.modal__overlay')?.addEventListener('click', () => {
                this.closeDeleteConfirmModal();
            });
        }

        // キーボードショートカット
        document.addEventListener('keydown', (e) => {
            // Ctrl+N または Cmd+N で新規タスク追加
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.taskForm.openForAdd();
            }
        });
    }

    /**
     * コンポーネント間の連携を設定
     */
    setupComponentInteractions() {
        // TaskForm の保存イベント
        this.taskForm.onSave((task) => {
            this.taskList.refresh();
            this.taskFilter.refresh();
            this.showToast('success', 'タスクを保存しました', `「${task.title}」を保存しました`);
        });

        // TaskList の編集イベント
        this.taskList.onEdit((task) => {
            this.taskForm.openForEdit(task);
        });

        // TaskList の削除イベント
        this.taskList.onDelete((taskId) => {
            this.showDeleteConfirmModal(taskId);
        });

        // TaskList のトグルイベント
        this.taskList.onToggle((task) => {
            const action = task.status === 'complete' ? '完了' : '未完了';
            this.showToast('info', `タスクを${action}にしました`, `「${task.title}」`);
            this.taskFilter.refresh();
        });

        // TaskFilter のフィルター変更イベント
        this.taskFilter.onFilterChange((filters) => {
            this.taskList.setFilters(filters);
        });
    }

    /**
     * 削除確認モーダルを表示
     * @param {string} taskId - タスクID
     */
    showDeleteConfirmModal(taskId) {
        this.pendingDeleteTaskId = taskId;
        if (this.deleteConfirmModal) {
            this.deleteConfirmModal.style.display = 'flex';
        }
    }

    /**
     * 削除確認モーダルを閉じる
     */
    closeDeleteConfirmModal() {
        this.pendingDeleteTaskId = null;
        if (this.deleteConfirmModal) {
            this.deleteConfirmModal.style.display = 'none';
        }
    }

    /**
     * 削除を確定
     */
    confirmDelete() {
        if (!this.pendingDeleteTaskId) return;

        const task = StorageService.getTaskById(this.pendingDeleteTaskId);
        const success = StorageService.deleteTask(this.pendingDeleteTaskId);

        if (success) {
            this.taskList.refresh();
            this.taskFilter.refresh();

            if (task) {
                this.showToast('success', 'タスクを削除しました', `「${task.title}」を削除しました`);
            } else {
                this.showToast('success', 'タスクを削除しました');
            }
        } else {
            this.showToast('error', 'エラー', 'タスクの削除に失敗しました');
        }

        this.closeDeleteConfirmModal();
    }

    /**
     * トースト通知を表示
     * @param {string} type - 通知タイプ ('success', 'error', 'warning', 'info')
     * @param {string} title - タイトル
     * @param {string} message - メッセージ
     */
    showToast(type, title, message = '') {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) return;

        // トースト要素を作成
        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;

        // アイコン
        const iconMap = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        const icon = document.createElement('div');
        icon.className = 'toast__icon';
        icon.textContent = iconMap[type] || 'ℹ';

        // コンテンツ
        const content = document.createElement('div');
        content.className = 'toast__content';

        const titleEl = document.createElement('div');
        titleEl.className = 'toast__title';
        titleEl.textContent = title;
        content.appendChild(titleEl);

        if (message) {
            const messageEl = document.createElement('div');
            messageEl.className = 'toast__message';
            messageEl.textContent = message;
            content.appendChild(messageEl);
        }

        // 閉じるボタン
        const closeBtn = document.createElement('button');
        closeBtn.className = 'toast__close';
        closeBtn.textContent = '×';
        closeBtn.setAttribute('aria-label', '閉じる');
        closeBtn.addEventListener('click', () => {
            toast.remove();
        });

        // 組み立て
        toast.appendChild(icon);
        toast.appendChild(content);
        toast.appendChild(closeBtn);

        // トーストを追加
        toastContainer.appendChild(toast);

        // 3秒後に自動で削除
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }
}

// アプリケーションを起動
new TodoApp();
