package it.desco.app;

import android.content.Context;

import com.google.android.gms.cast.framework.CastOptions;
import com.google.android.gms.cast.framework.OptionsProvider;
import com.google.android.gms.cast.framework.SessionProvider;

import java.util.List;

/** Il ricevitore Cast «Desco» registrato dall'utente (DECISIONI G16): la TV apre /?ricevitore=cast. */
public class OpzioniCast implements OptionsProvider {
  @Override public CastOptions getCastOptions(Context context) {
    return new CastOptions.Builder().setReceiverApplicationId(BuildConfig.CAST_APP_ID).build();
  }
  @Override public List<SessionProvider> getAdditionalSessionProviders(Context context) { return null; }
}
