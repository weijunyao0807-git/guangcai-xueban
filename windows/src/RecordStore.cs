using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using System.Collections.Generic;

internal sealed class RecordStore {
    readonly string file,secret,session;
    static readonly UTF8Encoding U8=new UTF8Encoding(false,true);
    internal static readonly JavaScriptSerializer Json=new JavaScriptSerializer {MaxJsonLength=2200000,RecursionLimit=80};
    internal RecordStore(string folder) {
        Directory.CreateDirectory(folder);file=Path.Combine(folder,"academic.v2.json");
        secret=Path.Combine(folder,"credential.dpapi");session=Path.Combine(folder,"session.marker");
    }
    static void Atomic(string path,byte[] data) {
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try {
            using(var fs=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)) {fs.Write(data,0,data.Length);fs.Flush(true);}
            if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);
        } finally {if(File.Exists(temp))File.Delete(temp);}
    }
    static void Check(string value) {
        if(value==null||value.Length>2097152)throw new InvalidDataException();
        var d=Json.DeserializeObject(value) as Dictionary<string,object>;
        if(d==null||!d.ContainsKey("courses")||!d.ContainsKey("plans")||!d.ContainsKey("grades")||
            !(d["courses"] is object[])||!(d["plans"] is object[])||!(d["grades"] is object[]))throw new InvalidDataException();
    }
    internal string Execute(string raw) {
        try {
            if(raw==null||raw.Length>2200000)return "error";
            var args=Json.DeserializeObject(raw) as object[];
            if(args==null||args.Length!=2)return "error";
            var op=args[0] as string;
            if(op=="ready")return "ok";
            if(op=="read") {
                if(!File.Exists(file))return "empty";
                if(new FileInfo(file).Length>8388608)return "error";
                string data=File.ReadAllText(file,U8);Check(data);return "data:"+data;
            }
            if(op=="wipe"){if(File.Exists(file))File.Delete(file);return "ok";}
            if(op=="save"){string data=args[1] as string;Check(data);Atomic(file,U8.GetBytes(data));return "ok";}
        }catch{}
        return "error";
    }
    internal bool HasSession { get {return File.Exists(session);}}
    internal void RememberSession(){Atomic(session,new byte[]{1});}
    internal void ForgetSession(){if(File.Exists(session))File.Delete(session);}
    internal void SaveLogin(string name,string password) {
        if(String.IsNullOrWhiteSpace(name)||name.Length>128||name.Contains("\n")||String.IsNullOrEmpty(password)||password.Length>256)throw new InvalidDataException();
        byte[] plain=U8.GetBytes(Json.Serialize(new string[]{name,password}));
        try{Atomic(secret,ProtectedData.Protect(plain,null,DataProtectionScope.CurrentUser));}finally{Array.Clear(plain,0,plain.Length);}
    }
    internal string[] Login() {
        try {
            if(!File.Exists(secret)||new FileInfo(secret).Length>16384)return null;
            byte[] plain=ProtectedData.Unprotect(File.ReadAllBytes(secret),null,DataProtectionScope.CurrentUser);
            try {var values=Json.Deserialize<string[]>(U8.GetString(plain));return values!=null&&values.Length==2?values:null;}
            finally {Array.Clear(plain,0,plain.Length);}
        }catch{return null;}
    }
    internal void ForgetLogin(){if(File.Exists(secret))File.Delete(secret);}
}
