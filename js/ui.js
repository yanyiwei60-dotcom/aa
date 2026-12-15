/**
 * 界面：加载遮罩、上传按钮、首次引导、保存图片、快捷键、状态条。
 */
import { STATE } from './config.js';
import { handleImageUpload } from './photos.js';
import { saveImage } from './capture.js';
import { isDemoMode } from './demo.js';

const SEEN_KEY = 'grand-luxury-tree:onboarded';
const GREETING_KEY = 'grand-luxury-tree:greeting';

let statusEl = null;
let debugEl = null;
let onboardingEl = null;

export function initUI() {
    statusEl = document.getElementById('status-info');
    debugEl = document.getElementById('debug-info');
    onboardingEl = document.getElementById('onboarding');

    document.getElementById('file-input').addEventListener('change', handleImageUpload);
    document.getElementById('folder-input').addEventListener('change', handleImageUpload);
    document.getElementById('save-btn').addEventListener('click', onSave);
    document.getElementById('help-btn').addEventListener('click', () => toggleOnboarding(true));
    document.getElementById('onboarding-close').addEventListener('click', () => toggleOnboarding(false));
    document.getElementById('apply-greeting-btn').addEventListener('click', applyGreeting);
    document.getElementById('share-greeting-btn').addEventListener('click', shareGreeting);
    loadGreeting();

    window.addEventListener('keydown', onKeyDown);

    if (!isDemoMode() && !hasSeenOnboarding()) toggleOnboarding(true);
}

function getGreetingFields() {
    return {
        to: document.getElementById('recipient-input').value.trim(),
        message: document.getElementById('message-input').value.trim(),
        from: document.getElementById('sender-input').value.trim(),
    };
}

function renderGreeting(greeting) {
    const title = document.getElementById('greeting-title');
    const message = document.getElementById('greeting-message');
    title.textContent = greeting.to ? `Merry Christmas, ${greeting.to}` : 'Merry Christmas';
    const lines = [greeting.message, greeting.from ? `— ${greeting.from}` : ''].filter(Boolean);
    message.textContent = lines.join(' ');
    message.hidden = lines.length === 0;
}

function loadGreeting() {
    const params = new URLSearchParams(location.search);
    let greeting = {};
    try { greeting = JSON.parse(localStorage.getItem(GREETING_KEY) || '{}'); } catch {}
    for (const key of ['to', 'message', 'from']) {
        if (params.has(key)) greeting[key] = params.get(key) || '';
        const input = document.getElementById(`${key === 'to' ? 'recipient' : key === 'from' ? 'sender' : 'message'}-input`);
        if (input) input.value = greeting[key] || '';
    }
    renderGreeting(greeting);
}

function applyGreeting() {
    const greeting = getGreetingFields();
    renderGreeting(greeting);
    try { localStorage.setItem(GREETING_KEY, JSON.stringify(greeting)); } catch {}
}

async function shareGreeting() {
    const button = document.getElementById('share-greeting-btn');
    const original = button.textContent;
    const url = new URL(location.href);
    url.search = '';
    for (const [key, value] of Object.entries(getGreetingFields())) {
        if (value) url.searchParams.set(key, value);
    }
    if (['localhost', '127.0.0.1'].includes(url.hostname)) {
        button.textContent = 'Publish first to share a link';
        setTimeout(() => button.textContent = original, 2200);
        return;
    }
    try {
        await navigator.clipboard.writeText(url.toString());
        button.textContent = 'Link copied';
    } catch {
        window.prompt('Copy this share link:', url.toString());
    }
    setTimeout(() => button.textContent = original, 1800);
}

/* ---------- 首次引导 ---------- */

function hasSeenOnboarding() {
    // 隐私模式下 localStorage 会直接抛异常，读不到就当没看过，无伤大雅
    try {
        return localStorage.getItem(SEEN_KEY) === '1';
    } catch {
        return false;
    }
}

function toggleOnboarding(show) {
    if (!onboardingEl) return;
    onboardingEl.hidden = !show;

    if (show) return;
    try {
        localStorage.setItem(SEEN_KEY, '1');
    } catch {
        // 存不下就算了，下次再弹一遍也不是什么大问题
    }
}

/* ---------- 保存图片 ---------- */

async function onSave(e) {
    const btn = e.currentTarget;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
        const ok = await saveImage();
        btn.textContent = ok ? 'Saved' : 'Failed';
    } catch (err) {
        console.error('[tree] 保存图片失败', err);
        btn.textContent = 'Failed';
    }

    setTimeout(() => {
        btn.textContent = label;
        btn.disabled = false;
    }, 1600);
}

/* ---------- 快捷键 ---------- */

function onKeyDown(e) {
    // 在输入框里打字时不触发快捷键
    if (e.target instanceof HTMLInputElement) return;
    // 放过一切组合键：Cmd/Ctrl+S 是「保存网页」，不该把树炸开；
    // Cmd+H 是 macOS 的隐藏窗口，Ctrl+D 是加书签，都不该被我们截胡。
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // 演示模式接管了形态切换，按键掺和进来只会打架
    if (isDemoMode()) return;

    if (e.key === 'Escape') {
        toggleOnboarding(false);
        return;
    }

    switch (e.key.toLowerCase()) {
        case 'h':
            // 隐藏全部 UI，方便截图 / 录屏当壁纸
            document.body.classList.toggle('ui-hidden-all');
            break;
        case 'd':
            // 手势调试数值默认藏起来，需要调阈值时按 D 打开
            document.body.classList.toggle('debug-visible');
            break;
        case 't':
            STATE.mode = 'TREE';
            STATE.focusTarget = null;
            break;
        case 's':
            STATE.mode = 'SCATTER';
            STATE.focusTarget = null;
            break;
    }
}

/* ---------- 状态显示 ---------- */

/** 面向用户的一行提示。 */
export function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
}

/** 手势原始数值，只有按过 D 才可见。 */
export function setDebug(text) {
    if (debugEl) debugEl.textContent = text;
}

export function hideLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 800);
}
