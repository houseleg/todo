/**
 * StorageService.js
 * localStorage操作を管理するシングルトンサービス
 */

import { Task } from '../models/Task.js';

const STORAGE_KEYS = {
    TASKS: 'todos_tasks',
    CATEGORIES: 'todos_categories',
    SETTINGS: 'todos_settings',
    VERSION: 'todos_version'
};

const CURRENT_VERSION = '1.0.0';

class StorageService {
    constructor() {
        if (StorageService.instance) {
            return StorageService.instance;
        }
        StorageService.instance = this;
        this.init();
    }

    /**
     * ストレージの初期化とマイグレーション
     */
    init() {
        // localStorageが利用可能かチェック
        if (!this.isLocalStorageAvailable()) {
            console.error('localStorage is not available');
            return;
        }

        // バージョンチェックとマイグレーション
        const version = localStorage.getItem(STORAGE_KEYS.VERSION);
        if (!version) {
            // 初回起動
            localStorage.setItem(STORAGE_KEYS.VERSION, CURRENT_VERSION);
            this.initializeStorage();
        } else if (version !== CURRENT_VERSION) {
            // バージョンアップ時のマイグレーション
            this.migrate(version, CURRENT_VERSION);
        }
    }

    /**
     * localStorageが利用可能かチェック
     * @returns {boolean} 利用可能かどうか
     */
    isLocalStorageAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * ストレージの初期化
     */
    initializeStorage() {
        if (!localStorage.getItem(STORAGE_KEYS.TASKS)) {
            localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify([]));
        }
        if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify([]));
        }
        if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
                language: 'ja',
                sortBy: 'dueDate',
                filterBy: 'all'
            }));
        }
    }

    /**
     * データマイグレーション
     * @param {string} fromVersion - 元のバージョン
     * @param {string} toVersion - 新しいバージョン
     */
    migrate(fromVersion, toVersion) {
        console.log(`Migrating from ${fromVersion} to ${toVersion}`);
        // 将来のバージョンアップ時にマイグレーション処理を追加
        localStorage.setItem(STORAGE_KEYS.VERSION, toVersion);
    }

    /**
     * すべてのタスクを取得
     * @returns {Task[]} タスクの配列
     */
    getAllTasks() {
        try {
            const tasksJSON = localStorage.getItem(STORAGE_KEYS.TASKS);
            if (!tasksJSON) {
                return [];
            }
            const tasks = JSON.parse(tasksJSON);
            return tasks.map(taskData => Task.fromJSON(taskData));
        } catch (error) {
            console.error('Error loading tasks:', error);
            return [];
        }
    }

    /**
     * IDでタスクを取得
     * @param {string} id - タスクID
     * @returns {Task|null} タスクまたはnull
     */
    getTaskById(id) {
        const tasks = this.getAllTasks();
        const taskData = tasks.find(task => task.id === id);
        return taskData || null;
    }

    /**
     * タスクを保存（追加または更新）
     * @param {Task} task - タスク
     * @returns {boolean} 成功したかどうか
     */
    saveTask(task) {
        try {
            const tasks = this.getAllTasks();
            const existingIndex = tasks.findIndex(t => t.id === task.id);

            // IDが未設定の場合は新規作成
            if (!task.id) {
                task.id = Task.generateId();
            }

            if (existingIndex >= 0) {
                // 既存のタスクを更新
                tasks[existingIndex] = task;
            } else {
                // 新しいタスクを追加
                tasks.push(task);
            }

            // カテゴリを更新
            this.updateCategories(task.categories);

            // 保存
            const tasksJSON = JSON.stringify(tasks.map(t => t.toJSON()));
            localStorage.setItem(STORAGE_KEYS.TASKS, tasksJSON);

            return true;
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                console.error('Storage quota exceeded');
                alert('ストレージ容量が不足しています。古いタスクを削除してください。');
            } else {
                console.error('Error saving task:', error);
            }
            return false;
        }
    }

    /**
     * タスクを削除
     * @param {string} id - タスクID
     * @returns {boolean} 成功したかどうか
     */
    deleteTask(id) {
        try {
            const tasks = this.getAllTasks();
            const filteredTasks = tasks.filter(task => task.id !== id);

            const tasksJSON = JSON.stringify(filteredTasks.map(t => t.toJSON()));
            localStorage.setItem(STORAGE_KEYS.TASKS, tasksJSON);

            // カテゴリの再計算
            this.recalculateCategories();

            return true;
        } catch (error) {
            console.error('Error deleting task:', error);
            return false;
        }
    }

    /**
     * すべてのカテゴリを取得
     * @returns {string[]} カテゴリの配列
     */
    getCategories() {
        try {
            const categoriesJSON = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
            if (!categoriesJSON) {
                return [];
            }
            return JSON.parse(categoriesJSON);
        } catch (error) {
            console.error('Error loading categories:', error);
            return [];
        }
    }

    /**
     * カテゴリを更新
     * @param {string[]} newCategories - 新しいカテゴリ
     */
    updateCategories(newCategories) {
        const existingCategories = this.getCategories();
        const uniqueCategories = [...new Set([...existingCategories, ...newCategories])];
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(uniqueCategories));
    }

    /**
     * カテゴリを再計算（すべてのタスクから）
     */
    recalculateCategories() {
        const tasks = this.getAllTasks();
        const allCategories = tasks.reduce((acc, task) => {
            return [...acc, ...task.categories];
        }, []);
        const uniqueCategories = [...new Set(allCategories)];
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(uniqueCategories));
    }

    /**
     * 設定を取得
     * @returns {Object} 設定オブジェクト
     */
    getSettings() {
        try {
            const settingsJSON = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (!settingsJSON) {
                return {
                    language: 'ja',
                    sortBy: 'dueDate',
                    filterBy: 'all'
                };
            }
            return JSON.parse(settingsJSON);
        } catch (error) {
            console.error('Error loading settings:', error);
            return {
                language: 'ja',
                sortBy: 'dueDate',
                filterBy: 'all'
            };
        }
    }

    /**
     * 設定を保存
     * @param {Object} settings - 設定オブジェクト
     * @returns {boolean} 成功したかどうか
     */
    saveSettings(settings) {
        try {
            const settingsJSON = JSON.stringify(settings);
            localStorage.setItem(STORAGE_KEYS.SETTINGS, settingsJSON);
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    }

    /**
     * すべてのデータをクリア（テスト用）
     */
    clearAll() {
        Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
        this.initializeStorage();
    }

    /**
     * データをエクスポート（JSON形式）
     * @returns {Object} エクスポートデータ
     */
    exportData() {
        return {
            version: CURRENT_VERSION,
            tasks: this.getAllTasks().map(t => t.toJSON()),
            categories: this.getCategories(),
            settings: this.getSettings(),
            exportedAt: new Date().toISOString()
        };
    }

    /**
     * データをインポート
     * @param {Object} data - インポートデータ
     * @returns {boolean} 成功したかどうか
     */
    importData(data) {
        try {
            if (data.tasks) {
                const tasksJSON = JSON.stringify(data.tasks);
                localStorage.setItem(STORAGE_KEYS.TASKS, tasksJSON);
            }
            if (data.categories) {
                const categoriesJSON = JSON.stringify(data.categories);
                localStorage.setItem(STORAGE_KEYS.CATEGORIES, categoriesJSON);
            }
            if (data.settings) {
                const settingsJSON = JSON.stringify(data.settings);
                localStorage.setItem(STORAGE_KEYS.SETTINGS, settingsJSON);
            }
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }
}

// シングルトンインスタンスをエクスポート
export default new StorageService();
