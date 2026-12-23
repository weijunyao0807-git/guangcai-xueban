package school.local.keban;

import android.app.AlertDialog;
import android.os.Build;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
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
        v.setFilterTouchesWhenObscured(true);
        v.setTextSize(16);v.setPadding(owner.px(15),owner.px(12),owner.px(15),owner.px(12));v.setMinHeight(owner.px(52));
        v.setTextColor(0xff1c1c1e);v.setHintTextColor(0xff747987);
        GradientDrawable fill=new GradientDrawable();fill.setColor(0xfff2f3f7);fill.setCornerRadius(owner.px(14));v.setBackground(fill);
        return v;
    }
    private static TextView label(MainActivity owner,String text,int size,int color,boolean bold){
        TextView view=new TextView(owner);view.setText(text);view.setTextSize(size);view.setTextColor(color);
        if(bold)view.setTypeface(Typeface.DEFAULT,Typeface.BOLD);view.setGravity(Gravity.START);return view;
    }
    private static LinearLayout.LayoutParams spaced(MainActivity owner,int top){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=owner.px(top);return p;
    }
    private static Button button(MainActivity owner,String text,boolean primary){
        Button b=new Button(owner);b.setText(text);b.setAllCaps(false);b.setTextSize(15);b.setGravity(Gravity.CENTER);
        b.setTypeface(Typeface.DEFAULT,Typeface.BOLD);b.setTextColor(primary?Color.WHITE:0xff007aff);
        b.setStateListAnimator(null);b.setMinHeight(owner.px(48));b.setFilterTouchesWhenObscured(true);
        GradientDrawable bg=new GradientDrawable();bg.setColor(primary?0xff007aff:0xfff2f5fa);bg.setCornerRadius(owner.px(15));b.setBackground(bg);return b;
    }
    static void show(MainActivity owner,boolean vpn){
        LinearLayout box=new LinearLayout(owner);box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(owner.px(22),owner.px(23),owner.px(22),owner.px(22));
        GradientDrawable surface=new GradientDrawable();surface.setColor(Color.WHITE);surface.setCornerRadius(owner.px(27));box.setBackground(surface);
        box.addView(label(owner,"广财学伴  ·  安全登录",12,0xff007aff,true));
        box.addView(label(owner,"登录并同步",25,0xff1c1c1e,true),spaced(owner,5));
        TextView description=label(owner,"首次输入统一身份认证账号。确认后仅在手机系统密钥库加密保存；学校要求人机验证时，请在校方页面完成。",13,0xff686e7a,false);
        description.setLineSpacing(owner.px(3),1);box.addView(description,spaced(owner,8));
        box.addView(label(owner,"学号或账号",12,0xff646775,true),spaced(owner,17));
        EditText account=field(owner,false),password=field(owner,true);
        if(owner.savedAccount!=null&&!owner.savedAccount.isEmpty())account.setText(owner.savedAccount);
        box.addView(account,spaced(owner,6));
        box.addView(label(owner,"统一身份认证密码",12,0xff646775,true),spaced(owner,13));
        box.addView(password,spaced(owner,6));
        TextView error=label(owner,"",13,0xffa42525,false);error.setVisibility(View.GONE);box.addView(error,spaced(owner,8));
        Button primary=button(owner,"记住密码并自动同步",true);box.addView(primary,spaced(owner,18));
        LinearLayout secondary=new LinearLayout(owner);secondary.setOrientation(LinearLayout.HORIZONTAL);
        Button cancel=button(owner,"稍后",false),manual=button(owner,"校方原页",false);
        LinearLayout.LayoutParams left=new LinearLayout.LayoutParams(0,-2,1);left.rightMargin=owner.px(8);
        secondary.addView(cancel,left);secondary.addView(manual,new LinearLayout.LayoutParams(0,-2,1));box.addView(secondary,spaced(owner,9));
        AlertDialog dialog=new AlertDialog.Builder(owner).setView(box).create();
        owner.credentialDialog=dialog;
        dialog.setOnDismissListener(d->{account.getText().clear();password.getText().clear();owner.credentialDialog=null;});
        dialog.show();
        if(dialog.getWindow()!=null){dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));}
        dialog.setCanceledOnTouchOutside(false);
        cancel.setOnClickListener(v->dialog.dismiss());
        manual.setOnClickListener(v->{dialog.dismiss();owner.openSchoolPageManually(vpn);});
        primary.setOnClickListener(v->{
            String name=account.getText().toString().trim(),secret=password.getText().toString();
            if(name.isEmpty()||secret.isEmpty()){error.setText("请输入学号与密码。");error.setVisibility(View.VISIBLE);return;}
            primary.setEnabled(false);account.setEnabled(false);password.setEnabled(false);dialog.setCancelable(false);
            cancel.setEnabled(false);manual.setEnabled(false);primary.setText("正在安全保存…");
            owner.saveLoginForSync(name,secret,vpn,message->{
                if(!dialog.isShowing())return;
                if(message.isEmpty()){dialog.dismiss();return;}
                error.setText(message);error.setVisibility(View.VISIBLE);
                primary.setText("记住密码并自动同步");primary.setEnabled(true);account.setEnabled(true);password.setEnabled(true);
                dialog.setCancelable(true);cancel.setEnabled(true);manual.setEnabled(true);
            });
        });
        (account.length()==0?account:password).requestFocus();
    }
}
