/*
 * Akshara — Telugu Font Studio (Android)
 * Copyright (c) 2026 brotherstwin. All rights reserved.
 *
 * Earning: Google AdMob ads (a banner at the bottom and an occasional full-screen ad after
 * downloads) with Google's consent form where the law requires it, plus a one-time
 * "Remove ads" purchase through Google Play Billing (product id: remove_ads).
 */
package com.brotherstwin.akshara;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.Toast;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

final class Monetization implements PurchasesUpdatedListener {

    interface Listener {
        void onStateChanged(String json);
    }

    static final String REMOVE_ADS = "remove_ads";
    private static final int DOWNLOADS_PER_AD = 3;            // full-screen ad at most every 3rd download
    private static final long MIN_GAP_MS = 2 * 60 * 1000L;     // and never within 2 minutes of the last one

    private final Activity act;
    private final FrameLayout adContainer;
    private final Listener listener;
    private final SharedPreferences prefs;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final AtomicBoolean adsStarted = new AtomicBoolean(false);

    private ConsentInformation consent;
    private BillingClient billing;
    private ProductDetails removeAdsProduct;
    private String price = "";

    private AdView banner;
    private InterstitialAd interstitial;
    private int downloads;
    private long lastFullScreenAd;

    Monetization(Activity activity, FrameLayout adContainer, Listener listener) {
        this.act = activity;
        this.adContainer = adContainer;
        this.listener = listener;
        this.prefs = activity.getSharedPreferences("akshara", Context.MODE_PRIVATE);
    }

    static boolean adsEnabled() {
        return BuildConfig.ADS_ENABLED;
    }

    boolean isAdFree() {
        return prefs.getBoolean("ad_free", false);
    }

    void start() {
        startBilling();
        if (adsEnabled() && !isAdFree()) startConsent();
        notifyState();
    }

    /* ------------------------------------------------------------ consent (UMP) */

    private void startConsent() {
        consent = UserMessagingPlatform.getConsentInformation(act);
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
        consent.requestConsentInfoUpdate(act, params,
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(act, formError -> {
                    if (consent.canRequestAds()) startAds();
                    notifyState();
                }),
                requestError -> {
                    if (consent.canRequestAds()) startAds();
                });
        // consent given in an earlier session: ads can start right away
        if (consent.canRequestAds()) startAds();
    }

    boolean privacyOptionsRequired() {
        return consent != null && consent.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    void showPrivacyOptions() {
        UserMessagingPlatform.showPrivacyOptionsForm(act, formError -> {
            if (formError != null) toast("Privacy settings aren't available right now");
        });
    }

    /* ------------------------------------------------------------ ads */

    private void startAds() {
        if (isAdFree() || !adsStarted.compareAndSet(false, true)) return;
        new Thread(() -> MobileAds.initialize(act, status -> ui.post(() -> {
            loadBanner();
            loadInterstitial();
        }))).start();
    }

    private void loadBanner() {
        if (isAdFree() || act.isFinishing()) return;
        banner = new AdView(act);
        banner.setAdUnitId(BuildConfig.ADMOB_BANNER_ID);
        DisplayMetrics dm = act.getResources().getDisplayMetrics();
        int widthDp = (int) (dm.widthPixels / dm.density);
        banner.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(act, widthDp));
        adContainer.removeAllViews();
        adContainer.addView(banner);
        adContainer.setVisibility(View.VISIBLE);
        banner.loadAd(new AdRequest.Builder().build());
    }

    private void loadInterstitial() {
        if (isAdFree()) return;
        InterstitialAd.load(act, BuildConfig.ADMOB_INTERSTITIAL_ID, new AdRequest.Builder().build(),
                new InterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(InterstitialAd ad) {
                        interstitial = ad;
                    }

                    @Override
                    public void onAdFailedToLoad(LoadAdError error) {
                        interstitial = null;
                    }
                });
    }

    /** Called after the person saves an image or font. */
    void onDownload() {
        if (isAdFree()) return;
        downloads++;
        long now = SystemClock.elapsedRealtime();
        if (interstitial == null || downloads % DOWNLOADS_PER_AD != 0 || now - lastFullScreenAd < MIN_GAP_MS) return;
        final InterstitialAd ad = interstitial;
        interstitial = null;
        lastFullScreenAd = now;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                loadInterstitial();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(AdError error) {
                loadInterstitial();
            }
        });
        ui.postDelayed(() -> {
            if (!act.isFinishing()) ad.show(act);
        }, 700);   // after the "Saved" message
    }

    void pause() {
        if (banner != null) banner.pause();
    }

    void resume() {
        if (banner != null) banner.resume();
    }

    void destroy() {
        if (banner != null) banner.destroy();
        if (billing != null) billing.endConnection();
    }

    private void hideAds() {
        if (banner != null) {
            banner.destroy();
            banner = null;
        }
        adContainer.removeAllViews();
        adContainer.setVisibility(View.GONE);
        interstitial = null;
    }

    /* ------------------------------------------------------------ "Remove ads" purchase */

    private void startBilling() {
        billing = BillingClient.newBuilder(act)
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        billing.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    restorePurchases();
                    queryProduct();
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // reconnects automatically
            }
        });
    }

    private void queryProduct() {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(REMOVE_ADS)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()))
                .build();
        billing.queryProductDetailsAsync(params, (result, details) -> {
            List<ProductDetails> list = details.getProductDetailsList();
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || list == null || list.isEmpty()) return;
            ProductDetails pd = list.get(0);
            ProductDetails.OneTimePurchaseOfferDetails offer = pd.getOneTimePurchaseOfferDetails();
            ui.post(() -> {
                removeAdsProduct = pd;
                price = offer != null ? offer.getFormattedPrice() : "";
                notifyState();
            });
        });
    }

    private void restorePurchases() {
        billing.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> {
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        ui.post(() -> handlePurchases(purchases, false));
                    }
                });
    }

    void buy() {
        if (removeAdsProduct == null) {
            toast("Purchase isn't available right now. Please try again later.");
            return;
        }
        BillingFlowParams.ProductDetailsParams item = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(removeAdsProduct)
                .build();
        billing.launchBillingFlow(act, BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(item))
                .build());
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            ui.post(() -> handlePurchases(purchases, true));
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            restorePurchases();
        } else if (code != BillingClient.BillingResponseCode.USER_CANCELED) {
            ui.post(() -> toast("The purchase didn't complete"));
        }
    }

    private void handlePurchases(List<Purchase> purchases, boolean fromPurchaseFlow) {
        boolean owned = false;
        for (Purchase p : purchases) {
            if (!p.getProducts().contains(REMOVE_ADS)) continue;
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                owned = true;
                if (!p.isAcknowledged()) {
                    billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder()
                            .setPurchaseToken(p.getPurchaseToken()).build(), r -> { });
                }
            } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING && fromPurchaseFlow) {
                toast("Payment pending. Ads will be removed when it completes.");
            }
        }
        if (fromPurchaseFlow) {
            if (owned) setAdFree(true);
        } else {
            setAdFree(owned);   // restore on start: also handles refunds
        }
    }

    private void setAdFree(boolean adFree) {
        boolean was = isAdFree();
        prefs.edit().putBoolean("ad_free", adFree).apply();
        if (adFree) {
            hideAds();
            if (!was) toast("Thank you! Ads are removed.");
        } else if (was && adsEnabled()) {
            adsStarted.set(false);
            startConsent();
        }
        notifyState();
    }

    /* ------------------------------------------------------------ state for the web app */

    String stateJson() {
        JSONObject o = new JSONObject();
        try {
            o.put("adFree", isAdFree());
            o.put("ads", adsEnabled());
            o.put("price", price);
            o.put("privacyOptions", privacyOptionsRequired());
            o.put("version", BuildConfig.VERSION_NAME);
        } catch (JSONException ignored) {
            // all values are simple
        }
        return o.toString();
    }

    private void notifyState() {
        listener.onStateChanged(stateJson());
    }

    private void toast(String msg) {
        Toast.makeText(act, msg, Toast.LENGTH_LONG).show();
    }
}
