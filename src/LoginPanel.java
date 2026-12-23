package school.local.keban;

import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.text.InputFilter;
import android.text.InputType;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import android.widget.*;
import java.util.UUID;
import org.json.JSONObject;
import static school.local.keban.MainActivity.*;

/** A short-lived native form. Credentials never touch the viewer, records or logs; opt-in auto login uses its own keystore-encrypted file. */
final class LoginPanel extends ScrollView {
    private final MainActivity owner;
    private final WebView page;
    private final String address;
    private final int generation;
    private final EditText account,password;
    private final TextView submit,note;
    private final CheckBox remember;
    private final boolean auto;
    private WebMessagePort channel;
    private boolean sending,sent,closed;
    private final Runnable timeout=()->manual("登录未完成，请在校方页面确认。不会重复提交。");

    static String script(String code,String url,String tag,String proof){
        return code+"("+JSONObject.quote(url)+","+JSONObject.quote(tag)+","+JSONObject.quote(proof)+")";
    }
    LoginPanel(MainActivity a,String url){this(a,url,a.savedAccount==null?"":a.savedAccount,a.savedSecret==null?"":a.savedSecret,false);}
    LoginPanel(MainActivity a,String url,String saved,String secret){this(a,url,saved,secret,true);}
    private LoginPanel(MainActivity a,String url,String accountPrefill,String secretPrefill,boolean automatic){
        super(a);owner=a;page=a.portal;generation=a.epoch;address=url;auto=automatic;
        final String saved=accountPrefill==null?"":accountPrefill;
        final String secret=secretPrefill==null?"":secretPrefill;
        setFillViewport(true);setBackgroundColor(0xfff4f6fb);setClickable(true);setSaveEnabled(false);
        setImportantForAutofill(IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        if(Build.VERSION.SDK_INT>=29)setImportantForContentCapture(IMPORTANT_FOR_CONTENT_CAPTURE_NO_EXCLUDE_DESCENDANTS);
        LinearLayout box=new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER_VERTICAL);
        box.setPadding(a.px(24),a.px(20),a.px(24),a.px(20));
        addView(box,new FrameLayout.LayoutParams(MATCH,WRAP));
        TextView brand=a.text("广财学伴   /   学校 WebVPN",14,BLUE);
        brand.setGravity(Gravity.START);box.addView(brand);
        TextView title=a.text("登录并同步",28,INK);
        title.setTypeface(Typeface.DEFAULT_BOLD);title.setGravity(Gravity.START);
        box.addView(title);
        note=a.text(!secret.isEmpty()?"正在使用本机保存的登录信息自动登录。":saved.isEmpty()?"登录状态有效时，下次同步无需再输密码。":"已记住学号，输入密码后按键盘「登录并同步」即可。",14,MUTED);
        note.setGravity(Gravity.START);box.addView(note);
        LinearLayout card=new LinearLayout(a);card.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg=new GradientDrawable();bg.setColor(Color.WHITE);bg.setCornerRadius(a.px(20));card.setBackground(bg);
        box.addView(card,space(20));
        account=field("学号或账号",false);password=field("统一身份认证密码",true);
        if(!saved.isEmpty())account.setText(saved);
        if(!secret.isEmpty())password.setText(secret);
        account.setImeActionLabel("下一步",EditorInfo.IME_ACTION_NEXT);
        password.setImeActionLabel("登录并同步",EditorInfo.IME_ACTION_DONE);
        card.addView(account,new LinearLayout.LayoutParams(MATCH,WRAP));
        View line=new View(a);line.setBackgroundColor(0xffe7ebf4);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(MATCH,1);lp.leftMargin=a.px(16);card.addView(line,lp);
        card.addView(password,new LinearLayout.LayoutParams(MATCH,WRAP));
        remember=new CheckBox(a);
        remember.setText("自动登录（账号和密码加密保存在本机）");remember.setTextSize(14);remember.setTextColor(MUTED);
        remember.setChecked(true);remember.setSaveEnabled(false);
        remember.setPadding(a.px(2),a.px(2),a.px(2),a.px(2));
        box.addView(remember,space(10));
        submit=a.button("登录并同步全部",true,v->send());submit.setMinHeight(a.px(52));
        submit.setFilterTouchesWhenObscured(true);box.addView(submit,space(12));
        TextView privacy=a.text("非校方应用。点登录后，学伴将本次输入交给上方校方地址的密码表单。勾选自动登录后，账号和密码用系统密钥库加密保存在应用私有目录，不写入任何记录或导出，仅用于下次同步时自动登录；账号与密码均遮挡显示，退出或清除本机数据时删除。",13,MUTED);
        privacy.setLineSpacing(a.px(3),1);privacy.setGravity(Gravity.START);
        box.addView(privacy,space(10));
        box.addView(a.button("使用校方原页登录",false,v->manual("请在校方页面完成登录或验证。")),space(14));
        account.setOnEditorActionListener((v,action,event)->{if(action!=EditorInfo.IME_ACTION_NEXT)return false;password.requestFocus();return true;});
        password.setOnEditorActionListener((v,action,event)->{if(action!=EditorInfo.IME_ACTION_DONE)return false;send();return true;});
        if(!auto)post(()->{
            if(closed)return;
            EditText focus=saved.isEmpty()?account:password;
            focus.requestFocus();
            ((InputMethodManager)owner.getSystemService(android.content.Context.INPUT_METHOD_SERVICE)).showSoftInput(focus,InputMethodManager.SHOW_IMPLICIT);
        });
    }
    // Auto mode is never attached to the screen: credentials go straight into the verified form's private port.
    void startAuto(){owner.timer.postDelayed(()->{if(!closed&&!sending)send();},180);}
    private LinearLayout.LayoutParams space(int top){
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(MATCH,WRAP);params.topMargin=owner.px(top);return params;
    }
    private EditText field(String hint,boolean secret){
        EditText e=new EditText(owner);
        e.setBackground(null);e.setHint(hint);e.setContentDescription(hint);e.setTextSize(17);
        e.setTextColor(INK);e.setHintTextColor(0xff77869c);
        e.setPadding(owner.px(17),owner.px(14),owner.px(14),owner.px(14));e.setMinHeight(owner.px(58));
        e.setSingleLine(true);e.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        e.setImeOptions((secret?EditorInfo.IME_ACTION_DONE:EditorInfo.IME_ACTION_NEXT)|EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING|EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(secret?256:128)});
        e.setTransformationMethod(new PasswordTransformationMethod(){
            @Override public CharSequence getTransformation(CharSequence raw,View view){return new Bullets(raw);}
            @Override public void onTextChanged(CharSequence text,int start,int before,int count){}
        });
        e.setTypeface(Typeface.DEFAULT);e.setFilterTouchesWhenObscured(true);e.setSaveEnabled(false);
        e.setImportantForAutofill(IMPORTANT_FOR_AUTOFILL_NO);
        if(Build.VERSION.SDK_INT>=29)e.setImportantForContentCapture(IMPORTANT_FOR_CONTENT_CAPTURE_NO);
        return e;
    }
    // Avoid the system's optional brief reveal of the most recently typed character.
    private static final class Bullets implements CharSequence {
        private final CharSequence raw;
        Bullets(CharSequence raw){this.raw=raw;}
        public int length(){return raw.length();}
        public char charAt(int i){return '•';}
        public CharSequence subSequence(int start,int end){
            char[] s=new char[end-start];java.util.Arrays.fill(s,'•');return new String(s);
        }
        public String toString(){return subSequence(0,length()).toString();}
    }
    private boolean current(){
        return !closed&&owner.login==this&&owner.portal==page&&owner.shield==null&&!owner.failed&&
            owner.epoch==generation&&address.equals(page.getUrl())&&SchoolPages.passwordPage(address);
    }
    private void send(){
        if(sending||!current())return;
        if(account.getText().toString().trim().isEmpty()||password.length()==0){
            note.setText("请填写账号和密码。");(account.length()==0?account:password).requestFocus();return;
        }
        final String name=account.getText().toString().trim();
        if(!auto){
            if(remember.isChecked())owner.rememberCredential(name,password.getText().toString());
            else owner.rememberAccount(name);
        }
        sending=true;submit.setEnabled(false);submit.setText("正在登录…");
        account.setEnabled(false);password.setEnabled(false);remember.setEnabled(false);
        hideKeyboard();owner.timer.postDelayed(timeout,6500);
        final String tag=UUID.randomUUID().toString(),proof=UUID.randomUUID().toString();
        page.evaluateJavascript(script(owner.loginScript,address,tag,proof),result->{
            if(!current())return;
            if(!"true".equals(result)){manual("校方登录页已变化，请直接在校方页面登录。");return;}
            try{
                WebMessagePort[] pair=page.createWebMessageChannel();
                final WebMessagePort bound=pair[0];channel=bound;
                channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                    @Override public void onMessage(WebMessagePort port,WebMessage message){
                        if(!current()||channel!=bound)return;
                        String data=message.getData();
                        if(!sent&&proof.equals(data)){
                            sent=true;
                            try{
                                // Transfer only through this document's private port. Never use URL, log or JS source.
                                bound.postMessage(new WebMessage(name+"\n"+password.getText()));
                            }catch(RuntimeException ex){manual("登录未完成，请在校方页面确认。");}
                            finally{erase();}
                        }else if(sent&&"challenge".equals(data)){owner.showManualOnLogin=false;manual("请在校方页面完成验证码，学伴将继续同步。");}
                        else if(sent&&"submitted".equals(data)){owner.showManualOnLogin=true;manual("已提交一次。如需验证，请按校方提示操作。");}
                        else manual("页面已变化，请在校方页面确认。");
                    }
                });
                page.postWebMessage(new WebMessage(tag,new WebMessagePort[]{pair[1]}),Uri.parse("https://sec.gdufe.edu.cn"));
            }catch(RuntimeException ex){manual("当前系统不支持快捷登录，请在校方页面登录。");}
        });
    }
    private void manual(String message){
        if(!closed&&owner.login==this)owner.useSchoolPage(message);
    }
    void onBackground(){
        erase();
        if(sending)manual("已停止本次快捷登录，请查看校方验证结果。");
    }
    private void erase(){account.getText().clear();password.getText().clear();}
    private void hideKeyboard(){
        if(getWindowToken()!=null)((InputMethodManager)owner.getSystemService(android.content.Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(getWindowToken(),0);
    }
    void release(){
        closed=true;owner.timer.removeCallbacks(timeout);erase();hideKeyboard();
        if(channel!=null){try{channel.close();}catch(RuntimeException ignored){}channel=null;}
    }
}
