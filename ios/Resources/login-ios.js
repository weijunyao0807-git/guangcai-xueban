// Executed in WKContentWorld.defaultClient with typed native arguments, never with embedded credentials.
// expected, account, password are callAsyncJavaScript arguments.
const here = new URL(expected);
const visible = e => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible";
const one = (scope, selector) => {
    const matches = scope.querySelectorAll(selector);
    return matches.length === 1 ? matches[0] : null;
};
function controls() {
    if (window !== window.top || document.visibilityState === "hidden" || !window.isSecureContext ||
        here.origin !== "https://sec.gdufe.edu.cn" || here.username || here.password || here.hash ||
        location.href !== here.href || !here.pathname.endsWith("/authserver/login") ||
        !here.search.startsWith("?service=")) return null;
    const form = one(document, "#pwdLoginDiv form.loginFromClass");
    if (!form || !["loginFromId", "pwdFromId"].includes(form.id) || form.method !== "post" ||
        (form.target && form.target !== "_self") || document.querySelector("base[target]")) return null;
    const target = new URL(form.action);
    if (target.origin !== here.origin || target.pathname !== here.pathname || target.hash ||
        target.username || target.password || (target.search && target.search !== here.search)) return null;
    const user = one(form, 'input#username[name="username"][type="text"]');
    const secret = one(form, 'input#password[type="password"]');
    const submit = one(form, "a#login_submit");
    if (![user, secret, submit].every(visible) || secret.form !== form || user.form !== form ||
        secret.name !== (form.id === "loginFromId" ? "userPassword" : "passwordText") ||
        user.disabled || secret.disabled || user.readOnly || secret.readOnly || submit.target ||
        submit.hasAttribute("formaction") || submit.hasAttribute("download") ||
        !["", "#", "javascript:void(0)", "javascript:void(0);", "javascript:;"].includes((submit.getAttribute("href") || "").trim())) return null;
    return {form, user, secret, submit};
}
const fields = controls();
if (!fields || typeof account !== "string" || !account || account.length > 128 ||
    typeof password !== "string" || !password || password.length > 256) return "changed";
const same = () => {
    const next = controls();
    return !!next && Object.keys(fields).every(k => fields[k] === next[k]);
};
const challenge = () => Array.from(document.querySelectorAll('input#captcha,input[autocomplete="one-time-code"],input#dynamicCode')).some(visible);
const write = (input, value) => {
    input.value = value;
    input.dispatchEvent(new Event("input", {bubbles: true}));
    input.dispatchEvent(new Event("change", {bubbles: true}));
};
if (challenge()) return "challenge";
fields.user.focus();
write(fields.user, account);
fields.user.blur();
await new Promise(resolve => setTimeout(resolve, 520));
if (!same()) return "changed";
if (challenge()) return "challenge";
write(fields.secret, password);
await new Promise(resolve => setTimeout(resolve, 120));
if (!same() || challenge()) return "challenge";
fields.submit.click();
return "submitted";
