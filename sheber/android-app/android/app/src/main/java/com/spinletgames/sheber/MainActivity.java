package com.spinletgames.sheber;

import android.os.Bundle;
import android.graphics.Color;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        int paper = Color.rgb(242, 229, 209);
        EdgeToEdge.enable(this, SystemBarStyle.light(paper, paper), SystemBarStyle.light(paper, paper));
    }
}
