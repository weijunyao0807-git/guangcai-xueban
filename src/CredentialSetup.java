package school.local.keban;

import android.app.AlertDialog;
import android.os.Build;
import android.content.DialogInterface;
import android.text.InputFilter;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.*;

/** Local, independent credential setup; never touches WebView or submits to a third party. */
final class CredentialSetup {
    private static EditText field(MainActivity owner,boolean secret){
        EditText v=new EditText(owner);
        v.setSingleLine(true);v.setHint(secret?"统一身份认证密码":"学号或账号");
        v.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        v.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING|EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        v.setFilters(new InputFilter[]{new InputFilter.LengthFilter(secret?256:128)});
        v.setSaveEnabled(false);v.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        if(Build.VERSION.SDK_INT>=29)v.setImportantForContentCapture(View.IMPORTANT_FOR_CONTENT_CAPTURE_NO);
        v.setFilterTouchesWhenObscured(true);return v;
    }
    static void show(MainActivity owner,boolean vpn){
        LinearLayout box=new LinearLayout(owner);box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(owner.px(24),owner.px(12),owner.px(24),owner.px(8));
        TextView description=new TextView(owner);
        description.setText("在此输入校方统一身份认证账号与密码。确认后仅在手机系统密钥库加密保存，之后自动登录并同步；学校需要人机验证时，请在校方页面完成。");
        box.addView(description);
        EditText account=field(owner,false),password=field(owner,true);
        if(owner.savedAccount!=null&&!owner.savedAccount.isEmpty())account.setText(owner.savedAccount);
        box.addView(account);box.addView(password);
        TextView error=new TextView(owner);error.setTextColor(0xffa42525);box.addView(error);
        AlertDialog dialog=new AlertDialog.Builder(owner).setTitle("广财学伴 · 登录并同步")
            .setView(box).setNegativeButton("稍后",null)
            .setNeutralButton("使用校方原页",(d,w)->owner.openSchoolPageManually(vpn))
            .setPositiveButton("记住密码并自动同步",null).create();
        owner.credentialDialog=dialog;
        dialog.setOnDismissListener(d->{account.getText().clear();password.getText().clear();owner.credentialDialog=null;});
        dialog.show();
        if(dialog.getWindow()!=null)dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        dialog.getButton(DialogInterface.BUTTON_POSITIVE).setOnClickListener(v->{
            String name=account.getText().toString().trim(),secret=password.getText().toString();
            if(name.isEmpty()||secret.isEmpty()){error.setText("请输入学号与密码。");return;}
            v.setEnabled(false);account.setEnabled(false);password.setEnabled(false);dialog.setCancelable(false);
            dialog.getButton(DialogInterface.BUTTON_NEGATIVE).setEnabled(false);
            dialog.getButton(DialogInterface.BUTTON_NEUTRAL).setEnabled(false);
            owner.saveLoginForSync(name,secret,vpn,message->{
                if(!dialog.isShowing())return;
                if(message.isEmpty()){dialog.dismiss();return;}
                error.setText(message);v.setEnabled(true);account.setEnabled(true);password.setEnabled(true);dialog.setCancelable(true);
                dialog.getButton(DialogInterface.BUTTON_NEGATIVE).setEnabled(true);
                dialog.getButton(DialogInterface.BUTTON_NEUTRAL).setEnabled(true);
            });
        });
        (account.length()==0?account:password).requestFocus();
    }
}
