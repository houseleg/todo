/**
 * TaskList.js
 * タスクリストコンポーネント
 */

import { Task } from '../models/Task.js';
import StorageService from '../services/StorageService.js';
import * as DOMUtils from '../utils/DOMUtils.js';
import * as DateUtils from '../utils/DateUtils.js';

export class TaskList {
    constructor() {
        this.container = document.getElementById('taskList');
        this.emptyState = document.getElementById('emptyState');

        this.tasks = [];
        this.filteredTasks = [];
        this.filters = {
            status: 'all', // 'all', 'incomplete', 'complete'
            category: 'all',
            sortBy: 'dueDate' // 'dueDate', 'priority', 'createdAt', 'title'
        };

        this.onEditCallback = null;
        this.onDeleteCallback = null;
        this.onToggleCallback = null;

        this.init();
    }

    /**
     * 初期化
     */
    init() {
        this.loadTasks();
        this.setupEventListeners();
    }

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // イベントデリゲーションでタスク項目のイベントを処理
        DOMUtils.delegate(this.container, '.task-item__checkbox', 'change', (event) => {
            const taskId = event.target.closest('.task-item').dataset.taskId;
            this.handleToggleStatus(taskId);
        });

        DOMUtils.delegate(this.container, '.btn-edit', 'click', (event) => {
            const taskId = event.target.closest('.task-item').dataset.taskId;
            this.handleEdit(taskId);
        });

        DOMUtils.delegate(this.container, '.btn-delete', 'click', (event) => {
            const taskId = event.target.closest('.task-item').dataset.taskId;
            this.handleDelete(taskId);
        });

        DOMUtils.delegate(this.container, '.task-item__category', 'click', (event) => {
            const category = event.target.dataset.category;
            this.handleCategoryClick(category);
        });
    }

    /**
     * タスクをロード
     */
    loadTasks() {
        this.tasks = StorageService.getAllTasks();
        this.applyFiltersAndSort();
        this.render();
    }

    /**
     * フィルターとソートを適用
     */
    applyFiltersAndSort() {
        let filtered = [...this.tasks];

        // ステータスフィルター
        if (this.filters.status !== 'all') {
            filtered = filtered.filter(task => task.status === this.filters.status);
        }

        // カテゴリフィルター
        if (this.filters.category !== 'all') {
            filtered = filtered.filter(task =>
                task.categories.includes(this.filters.category)
            );
        }

        // ソート
        filtered.sort((a, b) => {
            switch (this.filters.sortBy) {
                case 'dueDate':
                    return this.sortByDueDate(a, b);
                case 'priority':
                    return this.sortByPriority(a, b);
                case 'createdAt':
                    return this.sortByCreatedAt(a, b);
                case 'title':
                    return this.sortByTitle(a, b);
                default:
                    return 0;
            }
        });

        this.filteredTasks = filtered;
    }

    /**
     * 期限でソート
     */
    sortByDueDate(a, b) {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
    }

    /**
     * 優先度でソート
     */
    sortByPriority(a, b) {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    }

    /**
     * 作成日時でソート
     */
    sortByCreatedAt(a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
    }

    /**
     * タイトルでソート
     */
    sortByTitle(a, b) {
        return a.title.localeCompare(b.title, 'ja');
    }

    /**
     * フィルターを設定
     * @param {Object} filters - フィルターオブジェクト
     */
    setFilters(filters) {
        this.filters = { ...this.filters, ...filters };
        this.applyFiltersAndSort();
        this.render();
    }

    /**
     * レンダリング
     */
    render() {
        DOMUtils.empty(this.container);

        if (this.filteredTasks.length === 0) {
            DOMUtils.show(this.emptyState, 'block');
            return;
        }

        DOMUtils.hide(this.emptyState);

        this.filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            this.container.appendChild(taskElement);
        });
    }

    /**
     * タスク要素を作成
     * @param {Task} task - タスク
     * @returns {HTMLElement} タスク要素
     */
    createTaskElement(task) {
        const taskItem = DOMUtils.createElement('div', 'task-item', {
            dataset: { taskId: task.id }
        });

        // 完了状態のクラス
        if (task.status === 'complete') {
            taskItem.classList.add('task-item--complete');
        }

        // 期限ステータスのクラス
        if (task.dueDate && task.status !== 'complete') {
            if (task.isOverdue()) {
                taskItem.classList.add('task-item--overdue');
            } else if (task.isDueToday()) {
                taskItem.classList.add('task-item--due-today');
            }
        }

        // ヘッダー（チェックボックスとコンテンツ）
        const header = DOMUtils.createElement('div', 'task-item__header');

        const checkbox = DOMUtils.createElement('input', 'task-item__checkbox', {
            type: 'checkbox',
            checked: task.status === 'complete'
        });

        const content = DOMUtils.createElement('div', 'task-item__content');

        // タイトル
        const title = DOMUtils.createElement('div', 'task-item__title');
        title.textContent = task.title;

        content.appendChild(title);

        // 説明
        if (task.description) {
            const description = DOMUtils.createElement('div', 'task-item__description');
            description.textContent = task.description;
            content.appendChild(description);
        }

        header.appendChild(checkbox);
        header.appendChild(content);
        taskItem.appendChild(header);

        // メタ情報（優先度、期限）
        const meta = DOMUtils.createElement('div', 'task-item__meta');

        // 優先度
        const priority = DOMUtils.createElement('span', [
            'task-item__priority',
            `task-item__priority--${task.priority}`
        ]);
        const priorityLabels = {
            high: '優先度: 高',
            medium: '優先度: 中',
            low: '優先度: 低'
        };
        priority.textContent = priorityLabels[task.priority];
        meta.appendChild(priority);

        // 期限
        if (task.dueDate) {
            const dueDate = DOMUtils.createElement('span', 'task-item__due-date');
            const dueDateStatus = DateUtils.getDueDateStatus(task.dueDate);

            if (dueDateStatus === 'overdue') {
                dueDate.classList.add('task-item__due-date--overdue');
            } else if (dueDateStatus === 'today') {
                dueDate.classList.add('task-item__due-date--today');
            }

            const formattedDate = DateUtils.formatDate(task.dueDate, 'short');
            const label = DateUtils.getDueDateLabel(task.dueDate);
            dueDate.textContent = `期限: ${formattedDate} (${label})`;

            meta.appendChild(dueDate);
        }

        taskItem.appendChild(meta);

        // カテゴリ
        if (task.categories.length > 0) {
            const categories = DOMUtils.createElement('div', 'task-item__categories');

            task.categories.forEach(category => {
                const categoryTag = DOMUtils.createElement('span', 'task-item__category', {
                    dataset: { category }
                });
                categoryTag.textContent = `#${category}`;
                categories.appendChild(categoryTag);
            });

            taskItem.appendChild(categories);
        }

        // アクション（編集、削除ボタン）
        const actions = DOMUtils.createElement('div', 'task-item__actions');

        const editBtn = DOMUtils.createElement('button', ['btn', 'btn--small', 'btn--secondary', 'btn-edit']);
        editBtn.textContent = '編集';

        const deleteBtn = DOMUtils.createElement('button', ['btn', 'btn--small', 'btn--danger', 'btn-delete']);
        deleteBtn.textContent = '削除';

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);
        taskItem.appendChild(actions);

        return taskItem;
    }

    /**
     * ステータストグル処理
     * @param {string} taskId - タスクID
     */
    handleToggleStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        if (task.status === 'complete') {
            task.incomplete();
        } else {
            task.complete();
        }

        StorageService.saveTask(task);

        if (this.onToggleCallback) {
            this.onToggleCallback(task);
        }

        this.loadTasks();
    }

    /**
     * 編集処理
     * @param {string} taskId - タスクID
     */
    handleEdit(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        if (this.onEditCallback) {
            this.onEditCallback(task);
        }
    }

    /**
     * 削除処理
     * @param {string} taskId - タスクID
     */
    handleDelete(taskId) {
        if (this.onDeleteCallback) {
            this.onDeleteCallback(taskId);
        }
    }

    /**
     * カテゴリクリック処理
     * @param {string} category - カテゴリ名
     */
    handleCategoryClick(category) {
        // カテゴリフィルターを適用
        this.setFilters({ category });

        // カテゴリフィルターのドロップダウンも更新
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.value = category;
        }
    }

    /**
     * タスクを追加
     * @param {Task} task - タスク
     */
    addTask(task) {
        this.tasks.push(task);
        this.applyFiltersAndSort();
        this.render();
    }

    /**
     * タスクを更新
     * @param {Task} updatedTask - 更新されたタスク
     */
    updateTask(updatedTask) {
        const index = this.tasks.findIndex(t => t.id === updatedTask.id);
        if (index >= 0) {
            this.tasks[index] = updatedTask;
            this.applyFiltersAndSort();
            this.render();
        }
    }

    /**
     * タスクを削除
     * @param {string} taskId - タスクID
     */
    removeTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.applyFiltersAndSort();
        this.render();
    }

    /**
     * 編集コールバックを設定
     * @param {Function} callback - コールバック関数
     */
    onEdit(callback) {
        this.onEditCallback = callback;
    }

    /**
     * 削除コールバックを設定
     * @param {Function} callback - コールバック関数
     */
    onDelete(callback) {
        this.onDeleteCallback = callback;
    }

    /**
     * トグルコールバックを設定
     * @param {Function} callback - コールバック関数
     */
    onToggle(callback) {
        this.onToggleCallback = callback;
    }

    /**
     * リフレッシュ
     */
    refresh() {
        this.loadTasks();
    }
}
