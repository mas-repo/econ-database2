// Questions are loaded from the private repository through Apps Script.
// Dependencies: storage-sync.js (QuestionJsonSource)

const CONFIG = {
    // Deployed Apps Script web app `/exec` URL (not a secret). Same endpoint for
    // checkAccess, AI出題／追問, AI解釋, 回報問題, stem review, Git sync, and
    // issueSharedReadToken. Keys, hashes, and GITHUB_* stay in Script properties
    // — never put a token, owner, or repository name here.
    POE_PROXY_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycby6oxvp0-vcGRfB2zwXQxpKEnPrqqIfp86G2HMZj_Zbv4okxUtBSbCHjhwAX28ZZ_ED/exec'
};

window.addEventListener('DOMContentLoaded', () => {
    window.questionJsonSource = new QuestionJsonSource();
    console.log('✅ JSON question source initialized');
});
