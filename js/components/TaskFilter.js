/**
 * TaskFilter.js
 * タスクフィルターコンポーネント
 */

import StorageService from '../services/StorageService.js';

export class TaskFilter {
    constructor() {
        this.statusFilterContainer = document.getElementById('statusFilters');
        this.categoryFilter = document.getElementById('categoryFilter');
        this.sortBySelect = document.getElementById('sortBy');

        this.currentFilters = {
            status: 'all',
            category: 'all',
            sortBy: 'dueDate'
        };

        this.onFilterChangeCallback = null;

        this.init();
    }

    /**
     * 初期化
     */
    init() {
        this.loadSettings();
        this.setupEventListeners();
        this.updateCategoryOptions();
    }

    /**
     * 設定をロード
     */
    loadSettings() {
        const settings = StorageService.getSettings();
        if (settings) {
            this.currentFilters.sortBy = settings.sortBy || 'dueDate';
            this.currentFilters.filterBy = settings.filterBy || 'all';

            // UIに反映
            if (this.sortBySelect) {
                this.sortBySelect.value = this.currentFilters.sortBy;
            }
        }
    }

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // ステータスフィルタータブ
        if (this.statusFilterContainer) {
            this.statusFilterContainer.addEventListener('click', (e) => {
                if (e.target.classList.contains('filter-tab')) {
                    this.handleStatusFilterChange(e.target);
                }
            });
        }

        // カテゴリフィルター
        if (this.categoryFilter) {
            this.categoryFilter.addEventListener('change', (e) => {
                this.handleCategoryFilterChange(e.target.value);
            });
        }

        // ソート
        if (this.sortBySelect) {
            this.sortBySelect.addEventListener('change', (e) => {
                this.handleSortChange(e.target.value);
            });
        }
    }

    /**
     * ステータスフィルター変更処理
     * @param {HTMLElement} target - クリックされたタブ
     */
    handleStatusFilterChange(target) {
        const status = target.dataset.filter;

        // アクティブ状態を更新
        this.statusFilterContainer.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.remove('filter-tab--active');
        });
        target.classList.add('filter-tab--active');

        // フィルターを更新
        this.currentFilters.status = status;
        this.notifyFilterChange();
        this.saveSettings();
    }

    /**
     * カテゴリフィルター変更処理
     * @param {string} category - カテゴリ
     */
    handleCategoryFilterChange(category) {
        this.currentFilters.category = category;
        this.notifyFilterChange();
        this.saveSettings();
    }

    /**
     * ソート変更処理
     * @param {string} sortBy - ソート基準
     */
    handleSortChange(sortBy) {
        this.currentFilters.sortBy = sortBy;
        this.notifyFilterChange();
        this.saveSettings();
    }

    /**
     * フィルター変更を通知
     */
    notifyFilterChange() {
        if (this.onFilterChangeCallback) {
            this.onFilterChangeCallback(this.currentFilters);
        }
    }

    /**
     * カテゴリオプションを更新
     */
    updateCategoryOptions() {
        if (!this.categoryFilter) return;

        const categories = StorageService.getCategories();
        const currentValue = this.categoryFilter.value;

        // 既存のオプションをクリア（最初の「すべてのカテゴリ」は残す）
        while (this.categoryFilter.options.length > 1) {
            this.categoryFilter.remove(1);
        }

        // カテゴリを追加
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            this.categoryFilter.appendChild(option);
        });

        // 以前選択されていた値を復元（存在する場合）
        if (currentValue && categories.includes(currentValue)) {
            this.categoryFilter.value = currentValue;
        } else if (currentValue !== 'all') {
            this.categoryFilter.value = 'all';
            this.currentFilters.category = 'all';
        }
    }

    /**
     * 現在のフィルターを取得
     * @returns {Object} フィルターオブジェクト
     */
    getCurrentFilters() {
        return { ...this.currentFilters };
    }

    /**
     * フィルターを設定
     * @param {Object} filters - フィルターオブジェクト
     */
    setFilters(filters) {
        if (filters.status !== undefined) {
            this.currentFilters.status = filters.status;

            // UIを更新
            this.statusFilterContainer.querySelectorAll('.filter-tab').forEach(tab => {
                if (tab.dataset.filter === filters.status) {
                    tab.classList.add('filter-tab--active');
                } else {
                    tab.classList.remove('filter-tab--active');
                }
            });
        }

        if (filters.category !== undefined) {
            this.currentFilters.category = filters.category;
            if (this.categoryFilter) {
                this.categoryFilter.value = filters.category;
            }
        }

        if (filters.sortBy !== undefined) {
            this.currentFilters.sortBy = filters.sortBy;
            if (this.sortBySelect) {
                this.sortBySelect.value = filters.sortBy;
            }
        }

        this.notifyFilterChange();
    }

    /**
     * フィルターをリセット
     */
    resetFilters() {
        this.setFilters({
            status: 'all',
            category: 'all',
            sortBy: 'dueDate'
        });
        this.saveSettings();
    }

    /**
     * 設定を保存
     */
    saveSettings() {
        const settings = StorageService.getSettings();
        settings.sortBy = this.currentFilters.sortBy;
        settings.filterBy = this.currentFilters.status;
        StorageService.saveSettings(settings);
    }

    /**
     * フィルター変更コールバックを設定
     * @param {Function} callback - コールバック関数
     */
    onFilterChange(callback) {
        this.onFilterChangeCallback = callback;
    }

    /**
     * カテゴリリストを更新
     */
    refresh() {
        this.updateCategoryOptions();
    }
}
