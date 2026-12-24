internal static class SchoolFailure {
    internal static string Message(int status){
        if(status==429)return "教务系统请求过多，请稍后再试。";
        if(status>=500&&status<=599)return "教务系统繁忙或校方服务器异常，请稍后再试。";
        return null;
    }
    internal const string Probe="(function(){var h=document.querySelector('h1');return /^HTTP Status 5[0-9]{2}(?:\\b|\\s|-)/i.test((h?h.innerText:document.title||'').trim());})()";
}
