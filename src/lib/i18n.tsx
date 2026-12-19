"use client";

/**
 * EN / မြန်မာ language toggle for the customer-facing site.
 *
 * One central dictionary: `en` is the shop's current copy verbatim,
 * `my` is the Burmese for the same string. Where a string was
 * Burmese-only before (delivery explainer, promo, cancel dialog…),
 * `my` keeps that Burmese verbatim and `en` is its English pair.
 * Keys are typed (`TranslationKey = keyof typeof en`) and `my` must
 * satisfy `Record<TranslationKey, string>`, so a missing translation
 * fails typecheck instead of silently showing English.
 *
 * Not translated here: product names/descriptions/prices, category
 * values from the DB, admin, emails, metadata/OG, and checkout
 * validation errors (Burmese in both modes — see checkout-schema).
 *
 * Behaviour: initial lang is "en" so the first client render matches
 * SSR (no hydration mismatch); on mount the saved choice is read
 * from localStorage ("shoppie-lang") and applied. `setLang` persists
 * the choice and mirrors it onto <html lang> + <html data-lang> —
 * globals.css uses data-lang="my" to switch serif headlines to the
 * Baloo/Myanmar stack (Playfair has no Burmese glyphs).
 *
 * The default context (no provider) falls back to English with a
 * no-op setLang instead of throwing — error.tsx renders outside the
 * normal tree and must never crash on useLanguage().
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Lang = "en" | "my";

const STORAGE_KEY = "shoppie-lang";

const en = {
  // Header
  "nav.shop": "Shop",
  "nav.myOrders": "My orders",
  "nav.ordersShort": "Orders",
  "nav.admin": "Admin",
  "nav.staff": "Staff",
  "nav.cart": "Cart",
  "nav.cartAria": "Cart, {count} items",
  "nav.logIn": "Log in",
  "nav.logOut": "Log out",
  "nav.profile": "Profile",
  "nav.homeAria": "shoppie — home",
  "lang.toggleAria": "Language / ဘာသာစကား",

  // Profile page
  "profile.title": "Profile",
  "profile.email": "Email",
  "profile.phone": "Phone",
  "profile.saved": "Saved items",
  "profile.language": "Language",
  "profile.adminPanel": "Admin panel",
  "profile.staffPanel": "Staff panel",

  // Footer (AuthGate)
  "footer.tagline":
    "Everyday clothing for Myanmar — clean cuts, calm colours, honest prices in Kyats.",
  "footer.shop": "Shop",
  "footer.help": "Help",
  "footer.contact": "Contact",
  "footer.allProducts": "All products",
  "footer.men": "Men",
  "footer.women": "Women",
  "footer.kids": "Kids",
  "footer.deliveryFees": "Delivery & fees",
  "footer.paymentOptions": "Payment options",
  "footer.refunds": "Refunds",
  "footer.copyright": "© 2026 {name} · Yangon, Myanmar",

  // Home hero / stats / campaign / good-to-know (HomeSections)
  "hero.eyebrow": "The new collection",
  "hero.titleA": "Discover your ",
  "hero.titleAccent": "style.",
  "hero.subline":
    "Everyday clothes with a clean cut and honest prices — made to be worn on repeat, delivered across Myanmar.",
  "hero.cta": "Shop the collection",
  "hero.browseCategories": "Browse categories",
  "stats.aria": "Shop facts",
  "stats.deliveryAreas": "Delivery areas",
  "stats.flatFee": "Flat fee per order",
  "stats.yangonDelivery": "Yangon delivery",
  "stats.proofCheck": "Payment proof check",
  "stats.unitDays": " days",
  "stats.unitHr": " hr",
  "campaign.kicker": "The everyday edit · Campaign 01",
  "campaign.titleA": "Fewer, ",
  "campaign.titleAccent": "better",
  "campaign.titleB": " clothes.",
  "campaign.body":
    "No loud logos, no throwaway trends — just well-made pieces you'll reach for again and again.",
  "campaign.cta": "Shop the collection →",
  "info.eyebrow": "Good to know",
  "info.titleA": "Simple, ",
  "info.titleAccent": "start to finish.",
  "info.deliveryTitle": "Delivery",
  "info.deliveryBody":
    "One flat fee of {fee} per order. Yangon arrives within 2 days; other big cities within a week.",
  "info.paymentTitle": "Payment",
  "info.paymentBody":
    "Cash on delivery, KBZPay or WavePay. Uploaded payment proofs are verified within 1 hour.",
  "info.refundTitle": "If we can't deliver",
  "info.refundBody":
    "If your order can't be delivered, you get a full refund — no forms, no chasing.",

  // Shop home sections (ShopHome)
  "home.categoriesEyebrow": "Shop by category",
  "home.categoriesTitleA": "Start with the ",
  "home.categoriesTitleAccent": "basics.",
  "home.productCountOne": "{count} product",
  "home.productCountMany": "{count} products",
  "home.editEyebrow": "The most reached for",
  "home.editTitleA": "The ",
  "home.editTitleAccent": "everyday edit.",
  "home.viewAll": "View all",
  "home.searchPlaceholder": "Search — pants, ဘောင်းဘီ, polo…",
  "home.categoryFilterAria": "Category filter",
  "home.allCategories": "All",
  "home.savedChip": "Saved ({count})",
  "home.noSaved":
    "No saved items yet — tap the heart on a product to keep it here.",
  "home.noMatch": "No products match — try a different search.",

  // Hero gallery
  "gallery.prev": "Previous photos",
  "gallery.next": "Next photos",

  // Product card / quick add / variant picker
  "card.sample": "Sample",
  "card.soldOut": "Sold out",
  "card.from": "From {price}",
  "card.coloursAria": "Colours: {colours}",
  "card.quickAdd": "Quick Add",
  "card.save": "Save",
  "card.saved": "Saved",
  "quickAdd.aria": "Quick add {name}",
  "common.close": "Close",
  "picker.size": "Size",
  "picker.color": "Color",
  "picker.outOfStockSuffix": "{color} · Out of stock",
  "picker.notInSizeSuffix": "{color} · Not in this size",
  "picker.leftSuffix": "{color} ({stock} left)",
  "picker.outOfStockTitle": "{color} is out of stock in size {size}",
  "picker.notMadeTitle": "{color} is not made in size {size}",
  "picker.decreaseQty": "Decrease quantity",
  "picker.increaseQty": "Increase quantity",
  "picker.choose": "Choose size and color",
  "picker.outOfStock": "Out of stock",
  "picker.addToCart": "Add to cart",
  "toast.logInToShop": "Please log in to shop",
  "toast.addedToCart": "{name} ({size}, {color}) added to cart",

  // Product detail + related
  "detail.samplePhoto": "Sample photo",
  "detail.sampleCaption":
    "This is a sample photo — not the actual {color} colour.",
  "detail.share": "Share",
  "detail.shareAria": "Share {name}",
  "detail.shareText": "{name} — {price} at {shop}",
  "detail.photosAria": "{name} photos",
  "detail.showPhotoAria": "Show photo {index} of {total} for {name}",
  "detail.inStock": "{count} in stock",
  "detail.outOfStock": "Out of stock",
  "detail.deliveryLine":
    "Delivery {fee} per order · Yangon {yangonEta}, other big cities {otherEta}",
  "toast.linkCopied": "Link copied",
  "toast.linkCopyFailed": "Could not copy the link",
  "related.aria": "Related products",
  "related.eyebrow": "Keep browsing",
  "related.titleA": "You may also ",
  "related.titleAccent": "like.",

  // Delivery info / prepaid explainer / zone select
  "delivery.title": "Delivery",
  "delivery.aria": "Delivery information",
  "delivery.areas":
    "We deliver to — Yangon city ({count} townships)",
  "delivery.otherCities": "Other big cities",
  "delivery.feeLabel": "Delivery fee",
  "delivery.feeValue": "{fee} per order",
  "delivery.etaYangonLabel": "Time — Yangon city",
  "delivery.etaOtherLabel": "Time — other big cities",
  "delivery.etaYangon": "within 2 days of confirmation",
  "delivery.etaOther": "within 1 week of confirmation",
  "delivery.confirmNote": "The shop will confirm your order after you place it.",
  "prepaid.title": "Paying with {method}",
  "prepaid.step1": "Transfer the total {total} to {recipient} ({phone}).",
  "prepaid.step2":
    "Upload the transfer screenshot below (JPG / PNG / WebP, up to {maxMb} MB).",
  "prepaid.step3": "Admin will check the screenshot and confirm your order.",
  "prepaid.verifyLabel": "Payment verification time —",
  "prepaid.verifyValue": "within 1 hour of uploading the proof",
  "prepaid.refundLabel": "Refund —",
  "prepaid.refundValue":
    "if the order can't be delivered, the full amount is refunded",
  "prepaid.refundContact": "Contact the shop at {phone}.",
  "zone.label": "Delivery area",
  "zone.placeholder": "Choose your delivery area",
  "zone.yangonGroup": "Yangon city",
  "zone.citiesGroup": "Other big cities",
  "zone.otherGroup": "Other area",
  "zone.otherOption": "Other area (not listed)",
  "zone.fee": "Delivery {fee}",
  "zone.pickToSeeFee": "Choose your delivery area to see the delivery fee",
  "zone.undeliverable": "We can't deliver to this area yet.",

  // Cart
  "cart.emptyTitle": "Your cart is empty",
  "cart.emptyBody": "Browse the shop and add something you like.",
  "common.continueShopping": "Continue shopping",
  "cart.titleOne": "Cart ({count} item)",
  "cart.titleMany": "Cart ({count} items)",
  "cart.subtitle":
    "Review your items, then check out — pay by Cash on Delivery, KBZPay or WavePay.",
  "cart.each": "{size} · {color} · {price} each",
  "cart.remove": "Remove",
  "summary.title": "Summary",
  "summary.subtotalOne": "Subtotal ({count} item)",
  "summary.subtotalMany": "Subtotal ({count} items)",
  "summary.delivery": "Delivery",
  "summary.total": "Total",
  "summary.undeliverable": "Can't deliver",
  "summary.pickArea": "Choose your delivery area",
  "summary.feeNotIncluded":
    "The total doesn't include the delivery fee yet — it will be added once you choose your delivery area.",
  "cart.checkout": "Checkout",
  "cart.clear": "Clear cart",

  // Checkout
  "checkout.empty": "Your cart is empty.",
  "checkout.loadingAria": "Loading checkout",
  "checkout.placedTitle": "Order placed!",
  "checkout.placedBodyA": "Your order is ",
  "checkout.placedPending": "pending",
  "checkout.placedBodyB": " — the shop will confirm it soon.",
  "checkout.orderId": "Order ID:",
  "checkout.viewOrders": "View my orders",
  "checkout.title": "Checkout",
  "checkout.orderSummary": "Order summary",
  "checkout.editCart": "Edit cart",
  "checkout.eachQty": "{size} · {color} · {price} each × {quantity}",
  "checkout.items": "Items ({count})",
  "checkout.totalNoFee": "{amount} (delivery fee not included)",
  "checkout.name": "Name",
  "checkout.phone": "Phone",
  "checkout.address": "Delivery address",
  "checkout.addressPlaceholder": "Street, ward, township, city",
  "checkout.paymentMethod": "Payment method",
  "checkout.comingSoon": " (coming soon)",
  "checkout.codNote": "Cash on Delivery — pay when your order arrives.",
  "checkout.proofLabel": "Payment proof (screenshot)",
  "checkout.proofHint": "Upload the KBZPay / WavePay transfer screenshot.",
  "checkout.proofAfterZone":
    "Payment details will show once you choose your delivery area — the amount to transfer includes the delivery fee.",
  "checkout.placing": "Placing order…",
  "checkout.placeOrder": "Place order — {total}",
  "checkout.notDeliverable": "Not deliverable to this area",
  "checkout.chooseArea": "Choose a delivery area",
  "promo.label": "Promo code",
  "promo.applied": "Promo code applied",
  "promo.remove": "Remove",
  "promo.placeholder": "Enter promo code",
  "promo.apply": "Apply",
  "promo.checking": "Checking…",
  "promo.note":
    "The discount applies to the items total only — the delivery fee doesn't change.",
  "promo.line": "Promo code ({code})",
  "pay.cod": "Cash on Delivery",
  "pay.kbzpay": "KBZPay",
  "pay.wavepay": "WavePay",

  // My orders
  "orders.title": "My orders",
  "orders.loadingAria": "Loading orders",
  "orders.loadFailed": "Could not load orders.",
  "orders.empty": "You haven't placed any orders yet.",
  "orders.searchPlaceholder": "Search orders…",
  "orders.noResults": "No orders match — try another filter or search.",
  "orders.countNote": "{count} orders",
  "orders.all": "All",
  "orders.filterAria": "Filter by status",
  "orders.sortAria": "Sort orders",
  "orders.sortNewest": "Newest first",
  "orders.sortOldest": "Oldest first",
  "orders.sortTotalDesc": "Total: high to low",
  "orders.sortTotalAsc": "Total: low to high",
  "orders.colItems": "Items",
  "orders.colTotal": "Total",
  "orders.itemCountOne": "{count} item",
  "orders.itemCountMany": "{count} items",
  "orders.subtotal": "Subtotal",
  "orders.deliveryFee": "Delivery",
  "orders.discount": "Discount",
  "orders.cancelledNote":
    "This order was cancelled. If you already paid in advance, please contact the shop for your refund.",
  "orders.prevPage": "Previous",
  "orders.nextPage": "Next",
  "orders.pageRange": "{from}–{to} of {total}",
  "orders.reorder": "Reorder",
  "orders.adding": "Adding…",
  "orders.reorderAria": "Reorder order {id}",
  "orders.cancel": "Cancel order",
  "orders.cancelAria": "Cancel order {id}",
  "orders.promoTag": "Promo: {code}",
  "orders.deliverTo": "Deliver to",
  "orders.payment": "Payment · ",
  "orders.orderIdLine": "Order {id}",
  "status.pending": "Pending",
  "status.confirmed": "Confirmed",
  "status.delivering": "Delivering",
  "status.delivered": "Delivered",
  "status.cancelled": "Cancelled",
  "toast.reorderStockCheckFailed":
    "Could not check current stock — please try again",
  "toast.reorderCartFull":
    "Your cart already holds all available stock for these items",
  "toast.reorderNothing":
    "Nothing could be added — these items are out of stock or no longer available",
  "toast.reorderAddedOne": "{count} item added to cart",
  "toast.reorderAddedMany": "{count} items added to cart",
  "toast.reorderCappedOne": "{count} item capped at available stock",
  "toast.reorderCappedMany": "{count} items capped at available stock",
  "toast.reorderSkippedOne": "{count} item unavailable and skipped",
  "toast.reorderSkippedMany": "{count} items unavailable and skipped",
  "toast.orderCancelled": "Order cancelled.",
  "cancel.aria": "Confirm cancelling this order",
  "cancel.title": "Cancel this order?",
  "cancel.body":
    "Are you sure you want to cancel order #{id} (total {total})?",
  "cancel.prepaidNote":
    "This order was already paid in advance. Please contact the shop for your refund — 09-666500045 · kkaunghtetzanthar@gmail.com",
  "cancel.keep": "Keep order",
  "cancel.confirm": "Cancel order",
  "cancel.cancelling": "Cancelling…",

  // Auth (login / register / forgot / reset)
  "auth.intro":
    "Everyday clothes",
  "auth.browseProducts": "Browse products",
  "auth.browseAria": "shoppie — browse products",
  "auth.loginHeading": "Login",
  "auth.registerHeading": "Registration",
  "auth.panelWelcomeBack": "Welcome Back!",
  "auth.panelHaveAccount": "Already have an account?",
  "auth.panelLoginButton": "Login",
  "auth.panelHello": "Hello, Welcome!",
  "auth.panelNoAccount": "Don't have an account?",
  "auth.panelRegisterButton": "Register",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.name": "Name",
  "auth.phoneOptional": "Phone (optional)",
  "auth.showPassword": "Show password",
  "auth.hidePassword": "Hide password",
  "auth.forgotPassword": "Forgot password?",
  "auth.logIn": "Log in",
  "auth.loggingIn": "Logging in…",
  "auth.register": "Register",
  "auth.creatingAccount": "Creating account…",
  "auth.loginFailed": "Login failed",
  "auth.wrongEmail": "No account with this email. Check the email, or register.",
  "auth.wrongPassword": "Wrong password. Try again, or use Forgot password.",
  "auth.registrationFailed": "Registration failed",
  "toast.loggedIn": "Logged in",
  "toast.accountCreated": "Account created",
  "forgot.title": "Forgot password?",
  "forgot.body":
    "Enter the email you signed up with and we will send you a link to choose a new password.",
  "forgot.send": "Send reset link",
  "forgot.sending": "Sending…",
  "forgot.sentTitle": "Check your email",
  "forgot.sentBody":
    "If an account exists for this email, a reset link is on its way — it expires in 1 hour and can only be used once.",
  "auth.backToLogin": "Back to login",
  "reset.expiredTitle": "This reset link is expired or already used",
  "reset.expiredBody":
    "Reset links work once and expire after 1 hour. Ask for a new one and try again.",
  "reset.requestNew": "Request a new reset link",
  "reset.doneTitle": "Password changed",
  "reset.doneBody": "You can now log in with your new password.",
  "reset.title": "Choose a new password",
  "reset.newPassword": "New password",
  "reset.confirmPassword": "Confirm new password",
  "reset.save": "Reset password",
  "reset.saving": "Saving…",
  "reset.tooShort": "Password must be at least 8 characters",
  "reset.mismatch": "Passwords do not match",
  "reset.expiredError":
    "This reset link is expired or already used. Request a new one.",

  // 404 / error
  "notFound.titleA": "This page ",
  "notFound.titleAccent": "wandered off.",
  "notFound.body": "The page you are looking for does not exist.",
  "notFound.backHome": "Back to home",
  "error.eyebrow": "Oops",
  "error.titleA": "Something ",
  "error.titleAccent": "went wrong.",
  "error.body": "Please wait a moment and try again.",
  "error.tryAgain": "Try again",
} as const;

export type TranslationKey = keyof typeof en;

const my: Record<TranslationKey, string> = {
  "nav.shop": "ဆိုင်",
  "nav.myOrders": "ကျွန်ုပ်၏အော်ဒါများ",
  "nav.ordersShort": "အော်ဒါများ",
  "nav.admin": "Admin",
  "nav.staff": "ဝန်ထမ်း",
  "nav.cart": "ခြင်းတောင်း",
  "nav.cartAria": "ခြင်းတောင်း၊ ပစ္စည်း {count} ခု",
  "nav.logIn": "ဝင်ရန်",
  "nav.logOut": "ထွက်ရန်",
  "nav.profile": "ပရိုဖိုင်",
  "nav.homeAria": "shoppie — ပင်မစာမျက်နှာ",
  "lang.toggleAria": "ဘာသာစကား / Language",

  "profile.title": "ပရိုဖိုင်",
  "profile.email": "အီးမေးလ်",
  "profile.phone": "ဖုန်းနံပါတ်",
  "profile.saved": "သိမ်းထားသော ပစ္စည်းများ",
  "profile.language": "ဘာသာစကား",
  "profile.adminPanel": "Admin panel",
  "profile.staffPanel": "ဝန်ထမ်း panel",

  "footer.tagline":
    "မြန်မာပြည်အတွက် နေ့စဉ်ဝတ် အဝတ်အစားများ — သပ်ရပ်တဲ့ ချုပ်ရိုး၊ အေးချမ်းတဲ့ အရောင်တွေ၊ ကျပ်ငွေနဲ့ ရိုးသားတဲ့ စျေးနှုန်းများ။",
  "footer.shop": "စျေးဝယ်ရန်",
  "footer.help": "အကူအညီ",
  "footer.contact": "ဆက်သွယ်ရန်",
  "footer.allProducts": "ပစ္စည်းအားလုံး",
  "footer.men": "အမျိုးသား",
  "footer.women": "အမျိုးသမီး",
  "footer.kids": "ကလေး",
  "footer.deliveryFees": "ပို့ဆောင်မှုနှင့် ပို့ခ",
  "footer.paymentOptions": "ငွေပေးချေမှု နည်းလမ်းများ",
  "footer.refunds": "ငွေပြန်အမ်းခြင်း",
  "footer.copyright": "© 2026 {name} · ရန်ကုန်၊ မြန်မာ",

  "hero.eyebrow": "အသစ်ရောက်ရှိလာသော ကော်လက်ရှင်",
  "hero.titleA": "ကိုယ့်ရဲ့ ",
  "hero.titleAccent": "စတိုင်ကို ရှာဖွေပါ။",
  "hero.subline":
    "သပ်ရပ်တဲ့ ချုပ်ရိုးနဲ့ ရိုးသားတဲ့ စျေးနှုန်းရှိတဲ့ နေ့စဉ်ဝတ် အဝတ်အစားများ — ထပ်ခါထပ်ခါ ဝတ်ဖို့ လုပ်ထားပြီး မြန်မာတစ်ပြည်လုံး ပို့ဆောင်ပေးပါတယ်။",
  "hero.cta": "ကော်လက်ရှင်ကို ကြည့်ရန်",
  "hero.browseCategories": "အမျိုးအစားများ ကြည့်ရန်",
  "stats.aria": "ဆိုင် အချက်အလက်များ",
  "stats.deliveryAreas": "ပို့ဆောင်နိုင်သော ဒေသများ",
  "stats.flatFee": "တစ်အော်ဒါ ပို့ခ အသေ",
  "stats.yangonDelivery": "ရန်ကုန် ပို့ဆောင်ချိန်",
  "stats.proofCheck": "ငွေလွှဲပြေစာ စစ်ဆေးချိန်",
  "stats.unitDays": " ရက်",
  "stats.unitHr": " နာရီ",
  "campaign.kicker": "နေ့တိုင်းဝတ် ရွေးချယ်မှု · Campaign 01",
  "campaign.titleA": "အရေအတွက်နည်းနည်း၊ ",
  "campaign.titleAccent": "အရည်အသွေးကောင်းကောင်း",
  "campaign.titleB": " အဝတ်အစားများ။",
  "campaign.body":
    "လူမြင်ထင်ရှားတဲ့ လိုဂိုတွေ၊ တစ်ခါသုံးပြီး စွန့်ပစ်ရမယ့် ဖက်ရှင်တွေ မပါပါ — ထပ်ခါထပ်ခါ လက်လှမ်းယူဝတ်မယ့် ကောင်းမွန်စွာ ချုပ်လုပ်ထားတဲ့ အထည်တွေပဲ ဖြစ်ပါတယ်။",
  "campaign.cta": "ကော်လက်ရှင်ကို ကြည့်ရန် →",
  "info.eyebrow": "သိထားသင့်သော အချက်များ",
  "info.titleA": "အစကနေ အဆုံးထိ ",
  "info.titleAccent": "လွယ်ကူပါတယ်။",
  "info.deliveryTitle": "ပို့ဆောင်မှု",
  "info.deliveryBody":
    "တစ်အော်ဒါလျှင် ပို့ခ {fee} အသေ ဖြစ်ပါတယ်။ ရန်ကုန်မြို့တွင်း ၂ ရက်အတွင်း၊ အခြားမြို့ကြီးများ ၁ ပတ်အတွင်း ရောက်ပါမည်။",
  "info.paymentTitle": "ငွေပေးချေမှု",
  "info.paymentBody":
    "ပစ္စည်းရောက်မှ ငွေချေခြင်း၊ KBZPay သို့မဟုတ် WavePay ဖြင့် ပေးချေနိုင်ပါတယ်။ တင်ထားတဲ့ ငွေလွှဲပြေစာများကို ၁ နာရီအတွင်း စစ်ဆေးပေးပါတယ်။",
  "info.refundTitle": "မပို့နိုင်ခဲ့ပါက",
  "info.refundBody":
    "အော်ဒါကို မပို့နိုင်ခဲ့ပါက ငွေအပြည့် ပြန်အမ်းပေးပါတယ် — ဖောင်ဖြည့်စရာ၊ လိုက်မေးစရာ မလိုပါ။",

  "home.categoriesEyebrow": "အမျိုးအစားအလိုက် ကြည့်ရန်",
  "home.categoriesTitleA": "အခြေခံလေးတွေကနေ ",
  "home.categoriesTitleAccent": "စလိုက်ပါ။",
  "home.productCountOne": "ပစ္စည်း {count} ခု",
  "home.productCountMany": "ပစ္စည်း {count} ခု",
  "home.editEyebrow": "အဝတ်အများဆုံး",
  "home.editTitleA": "နေ့တိုင်းဝတ် ",
  "home.editTitleAccent": "အကောင်းဆုံးရွေးချယ်မှု။",
  "home.viewAll": "အားလုံးကြည့်ရန်",
  "home.searchPlaceholder": "ရှာရန် — pants, ဘောင်းဘီ, polo…",
  "home.categoryFilterAria": "အမျိုးအစား ရွေးချယ်မှု",
  "home.allCategories": "အားလုံး",
  "home.savedChip": "သိမ်းထားသည် ({count})",
  "home.noSaved":
    "သိမ်းထားတဲ့ ပစ္စည်း မရှိသေးပါ — ပစ္စည်းပေါ်က နှလုံးပုံကို နှိပ်ပြီး ဒီမှာ သိမ်းထားနိုင်ပါတယ်။",
  "home.noMatch": "ကိုက်ညီတဲ့ ပစ္စည်း မတွေ့ပါ — အခြား စကားလုံးနဲ့ ရှာကြည့်ပါ။",

  "gallery.prev": "ယခင်ပုံများ",
  "gallery.next": "နောက်ပုံများ",

  "card.sample": "နမူနာ",
  "card.soldOut": "ကုန်သွားပါပြီ",
  "card.from": "{price} မှစ၍",
  "card.coloursAria": "အရောင်များ: {colours}",
  "card.quickAdd": "အမြန်ထည့်ရန်",
  "card.save": "သိမ်းရန်",
  "card.saved": "သိမ်းထားပြီး",
  "quickAdd.aria": "{name} ကို အမြန်ထည့်ရန်",
  "common.close": "ပိတ်ရန်",
  "picker.size": "အရွယ်အစား",
  "picker.color": "အရောင်",
  "picker.outOfStockSuffix": "{color} · ကုန်နေပါတယ်",
  "picker.notInSizeSuffix": "{color} · ဒီအရွယ်မှာ မရှိပါ",
  "picker.leftSuffix": "{color} ({stock} ခု ကျန်)",
  "picker.outOfStockTitle": "{color} အရောင်သည် {size} အရွယ်မှာ ကုန်နေပါတယ်",
  "picker.notMadeTitle": "{color} အရောင်ကို {size} အရွယ်ဖြင့် မထုတ်ပါ",
  "picker.decreaseQty": "အရေအတွက် လျှော့ရန်",
  "picker.increaseQty": "အရေအတွက် တိုးရန်",
  "picker.choose": "အရွယ်နှင့် အရောင် ရွေးပါ",
  "picker.outOfStock": "ကုန်နေပါတယ်",
  "picker.addToCart": "ခြင်းတောင်းထဲ ထည့်ရန်",
  "toast.logInToShop": "စျေးဝယ်ရန် အရင် ဝင်ရောက်ပေးပါ",
  "toast.addedToCart": "{name} ({size}, {color}) ကို ခြင်းတောင်းထဲ ထည့်ပြီးပါပြီ",

  "detail.samplePhoto": "နမူနာ ပုံ",
  "detail.sampleCaption":
    "ဒီပုံက နမူနာပါ — {color} အရောင်ရဲ့ ပုံအစစ် မဟုတ်ပါ။",
  "detail.share": "မျှဝေရန်",
  "detail.shareAria": "{name} ကို မျှဝေရန်",
  "detail.shareText": "{name} — {shop} မှာ {price}",
  "detail.photosAria": "{name} ပုံများ",
  "detail.showPhotoAria": "{name} အတွက် ပုံ {total} ပုံအနက် {index} ပုံကို ပြရန်",
  "detail.inStock": "{count} ခု လက်ကျန်ရှိပါတယ်",
  "detail.outOfStock": "ကုန်နေပါတယ်",
  "detail.deliveryLine":
    "ပို့ခ တစ်အော်ဒါ {fee} · ရန်ကုန်မြို့တွင်း {yangonEta}၊ အခြားမြို့ကြီးများ {otherEta}",
  "toast.linkCopied": "Link ကို ကူးယူပြီးပါပြီ",
  "toast.linkCopyFailed": "Link ကို ကူးယူ၍ မရပါ",
  "related.aria": "ဆက်စပ် ပစ္စည်းများ",
  "related.eyebrow": "ဆက်လက် ကြည့်ရှုရန်",
  "related.titleA": "ဒါတွေကိုလည်း ",
  "related.titleAccent": "ကြိုက်နိုင်ပါတယ်။",

  "delivery.title": "ပို့ဆောင်မှု",
  "delivery.aria": "ပို့ဆောင်မှု အချက်အလက်",
  "delivery.areas": "ပို့ဆောင်နိုင်တဲ့ ဒေသ — ရန်ကုန်မြို့တွင်း ({count} မြို့နယ်)",
  "delivery.otherCities": "အခြားမြို့ကြီးများ",
  "delivery.feeLabel": "ပို့ခ",
  "delivery.feeValue": "တစ်အော်ဒါ {fee}",
  "delivery.etaYangonLabel": "ကြာချိန် — ရန်ကုန်မြို့တွင်း",
  "delivery.etaOtherLabel": "ကြာချိန် — အခြားမြို့ကြီးများ",
  "delivery.etaYangon": "အော်ဒါအတည်ပြုပြီး ၂ ရက်အတွင်း",
  "delivery.etaOther": "အော်ဒါအတည်ပြုပြီး ၁ ပတ်အတွင်း",
  "delivery.confirmNote": "အော်ဒါတင်ပြီးနောက် ဆိုင်က အတည်ပြုပေးပါမည်။",
  "prepaid.title": "{method} ဖြင့် ငွေပေးချေခြင်း",
  "prepaid.step1": "စုစုပေါင်း {total} ကို {recipient} ({phone}) သို့ လွှဲပါ။",
  "prepaid.step2":
    "လွှဲပြီးကြောင်း screenshot ကို အောက်တွင် တင်ပါ (JPG / PNG / WebP, {maxMb} MB အထိ)။",
  "prepaid.step3": "Admin က screenshot ကို စစ်ဆေးပြီး အော်ဒါကို အတည်ပြုပါမည်။",
  "prepaid.verifyLabel": "ငွေလွှဲအတည်ပြုချိန် —",
  "prepaid.verifyValue": "proof တင်ပြီးနောက် ၁ နာရီအတွင်း",
  "prepaid.refundLabel": "ငွေပြန်အမ်းခြင်း —",
  "prepaid.refundValue": "အော်ဒါမပို့နိုင်ပါက ပေးထားတဲ့ငွေ အပြည့်ပြန်အမ်းမည်",
  "prepaid.refundContact": "ဆိုင်ကို {phone} သို့ ဆက်သွယ်ပါ။",
  "zone.label": "ပို့မည့်ဒေသ",
  "zone.placeholder": "ပို့မည့်ဒေသ ရွေးပါ",
  "zone.yangonGroup": "ရန်ကုန်မြို့တွင်း",
  "zone.citiesGroup": "အခြားမြို့ကြီးများ",
  "zone.otherGroup": "အခြားဒေသ",
  "zone.otherOption": "အခြားဒေသ (စာရင်းတွင်မပါသော)",
  "zone.fee": "ပို့ခ {fee}",
  "zone.pickToSeeFee": "ပို့ခတွက်ရန် ပို့မည့်ဒေသကို ရွေးပါ",
  "zone.undeliverable": "ဤဒေသသို့ လောလောဆယ် မပို့ဆောင်နိုင်သေးပါ။",

  "cart.emptyTitle": "ခြင်းတောင်း ဗလာဖြစ်နေပါတယ်",
  "cart.emptyBody": "ဆိုင်ကို ကြည့်ပြီး ကြိုက်တာလေး ထည့်လိုက်ပါ။",
  "common.continueShopping": "စျေးဆက်ဝယ်ရန်",
  "cart.titleOne": "ခြင်းတောင်း (ပစ္စည်း {count} ခု)",
  "cart.titleMany": "ခြင်းတောင်း (ပစ္စည်း {count} ခု)",
  "cart.subtitle":
    "ပစ္စည်းများကို ပြန်စစ်ပြီး အော်ဒါတင်ပါ — ပစ္စည်းရောက်မှ ငွေချေ၊ KBZPay သို့မဟုတ် WavePay ဖြင့် ပေးချေနိုင်ပါတယ်။",
  "cart.each": "{size} · {color} · တစ်ခု {price}",
  "cart.remove": "ဖယ်ရှားရန်",
  "summary.title": "အကျဉ်းချုပ်",
  "summary.subtotalOne": "ပစ္စည်းတန်ဖိုး (ပစ္စည်း {count} ခု)",
  "summary.subtotalMany": "ပစ္စည်းတန်ဖိုး (ပစ္စည်း {count} ခု)",
  "summary.delivery": "ပို့ခ",
  "summary.total": "စုစုပေါင်း",
  "summary.undeliverable": "မပို့ဆောင်နိုင်ပါ",
  "summary.pickArea": "ပို့မည့်ဒေသ ရွေးပါ",
  "summary.feeNotIncluded":
    "စုစုပေါင်းတွင် ပို့ခ မပါသေးပါ — ပို့မည့်ဒေသ ရွေးပြီးမှ ပို့ခ ပေါင်းပါမည်။",
  "cart.checkout": "အော်ဒါတင်ရန်",
  "cart.clear": "ခြင်းတောင်း ရှင်းရန်",

  "checkout.empty": "ခြင်းတောင်းထဲတွင် ပစ္စည်း မရှိပါ။",
  "checkout.loadingAria": "အော်ဒါစာမျက်နှာ ဖွင့်နေပါတယ်",
  "checkout.placedTitle": "အော်ဒါ တင်ပြီးပါပြီ!",
  "checkout.placedBodyA": "သင့်အော်ဒါသည် ",
  "checkout.placedPending": "အတည်ပြုရန် စောင့်နေဆဲ",
  "checkout.placedBodyB": " ဖြစ်ပါတယ် — ဆိုင်က မကြာခင် အတည်ပြုပေးပါမည်။",
  "checkout.orderId": "အော်ဒါ ID:",
  "checkout.viewOrders": "ကျွန်ုပ်၏အော်ဒါများ ကြည့်ရန်",
  "checkout.title": "အော်ဒါတင်ရန်",
  "checkout.orderSummary": "အော်ဒါ အကျဉ်းချုပ်",
  "checkout.editCart": "ခြင်းတောင်း ပြင်ရန်",
  "checkout.eachQty": "{size} · {color} · တစ်ခု {price} × {quantity}",
  "checkout.items": "ပစ္စည်းများ ({count})",
  "checkout.totalNoFee": "{amount} (ပို့ခ မပါ)",
  "checkout.name": "အမည်",
  "checkout.phone": "ဖုန်းနံပါတ်",
  "checkout.address": "ပို့မည့်လိပ်စာ",
  "checkout.addressPlaceholder": "လမ်း၊ ရပ်ကွက်၊ မြို့နယ်၊ မြို့",
  "checkout.paymentMethod": "ငွေပေးချေမှု နည်းလမ်း",
  "checkout.comingSoon": " (မကြာမီ)",
  "checkout.codNote": "ပစ္စည်းရောက်မှ ငွေပေးချေပါ။",
  "checkout.proofLabel": "ငွေလွှဲပြေစာ (screenshot)",
  "checkout.proofHint": "KBZPay / WavePay ငွေလွှဲ screenshot ကို တင်ပေးပါ။",
  "checkout.proofAfterZone":
    "ငွေလွှဲအချက်အလက်ကို ပို့မည့်ဒေသ ရွေးပြီးမှ ပြပါမည် — လွှဲရမည့် ပမာဏတွင် ပို့ခ ပါဝင်ပါသည်။",
  "checkout.placing": "အော်ဒါ တင်နေပါတယ်…",
  "checkout.placeOrder": "အော်ဒါတင်မည် — {total}",
  "checkout.notDeliverable": "ဒီဒေသသို့ မပို့နိုင်ပါ",
  "checkout.chooseArea": "ပို့မည့်ဒေသ ရွေးပါ",
  "promo.label": "ပရိုမိုကုဒ်",
  "promo.applied": "ပရိုမိုကုဒ် အသုံးပြုပြီးပါပြီ",
  "promo.remove": "ဖယ်ရှားရန်",
  "promo.placeholder": "ပရိုမိုကုဒ် ထည့်ပါ",
  "promo.apply": "အသုံးပြုရန်",
  "promo.checking": "စစ်ဆေးနေသည်…",
  "promo.note":
    "လျှော့စျေးသည် ပစ္စည်းတန်ဖိုးအတွက်သာ ဖြစ်ပြီး ပို့ခ မပြောင်းလဲပါ။",
  "promo.line": "ပရိုမိုကုဒ် ({code})",
  "pay.cod": "COD (ပစ္စည်းရောက်မှ ငွေချေ)",
  "pay.kbzpay": "KBZPay",
  "pay.wavepay": "WavePay",

  "orders.title": "ကျွန်ုပ်၏အော်ဒါများ",
  "orders.loadingAria": "အော်ဒါများ ဖွင့်နေပါတယ်",
  "orders.loadFailed": "အော်ဒါများ ဖွင့်၍ မရပါ။",
  "orders.empty": "အော်ဒါ တစ်ခုမှ မတင်ရသေးပါ။",
  "orders.searchPlaceholder": "အော်ဒါ ရှာရန်…",
  "orders.noResults": "ကိုက်ညီတဲ့ အော်ဒါ မရှိပါ — filter / search ပြန်စစ်ကြည့်ပါ။",
  "orders.countNote": "အော်ဒါ {count} ခု",
  "orders.all": "အားလုံး",
  "orders.filterAria": "အခြေအနေအလိုက် စစ်ရန်",
  "orders.sortAria": "အော်ဒါများ စီရန်",
  "orders.sortNewest": "အသစ်ဆုံး အရင်",
  "orders.sortOldest": "အဟောင်းဆုံး အရင်",
  "orders.sortTotalDesc": "စုစုပေါင်း: များမှ နည်း",
  "orders.sortTotalAsc": "စုစုပေါင်း: နည်းမှ များ",
  "orders.colItems": "ပစ္စည်းများ",
  "orders.colTotal": "စုစုပေါင်း",
  "orders.itemCountOne": "{count} ခု",
  "orders.itemCountMany": "{count} ခု",
  "orders.subtotal": "ပစ္စည်းစုစုပေါင်း",
  "orders.deliveryFee": "ပို့ခ",
  "orders.discount": "လျှော့စျေး",
  "orders.cancelledNote":
    "ဒီအော်ဒါကို ဖျက်သိမ်းပြီးပါပြီ။ ငွေကြိုလွှဲထားခဲ့ရင် ငွေပြန်အမ်းရန် ဆိုင်ကို ဆက်သွယ်ပေးပါ။",
  "orders.prevPage": "အရင်",
  "orders.nextPage": "နောက်",
  "orders.pageRange": "{from}–{to} / {total}",
  "orders.reorder": "ပြန်မှာရန်",
  "orders.adding": "ထည့်နေပါတယ်…",
  "orders.reorderAria": "အော်ဒါ {id} ကို ပြန်မှာရန်",
  "orders.cancel": "ဖျက်သိမ်းရန်",
  "orders.cancelAria": "အော်ဒါ {id} ကို ဖျက်သိမ်းရန်",
  "orders.promoTag": "ပရိုမိုကုဒ်: {code}",
  "orders.deliverTo": "ပို့မည့်လိပ်စာ",
  "orders.payment": "ငွေပေးချေမှု · ",
  "orders.orderIdLine": "အော်ဒါ {id}",
  "status.pending": "စောင့်ဆိုင်းဆဲ",
  "status.confirmed": "အတည်ပြုပြီး",
  "status.delivering": "ပို့ဆောင်နေဆဲ",
  "status.delivered": "ပို့ဆောင်ပြီး",
  "status.cancelled": "ဖျက်သိမ်းပြီး",
  "toast.reorderStockCheckFailed":
    "လက်ကျန် စစ်ဆေး၍ မရပါ — ထပ်ကြိုးစားပေးပါ",
  "toast.reorderCartFull":
    "ဒီပစ္စည်းတွေရဲ့ လက်ကျန်အားလုံး ခြင်းတောင်းထဲမှာ ရှိနေပြီးပါပြီ",
  "toast.reorderNothing":
    "ဘာမှ ထည့်၍ မရပါ — ဒီပစ္စည်းတွေ ကုန်နေတာ သို့မဟုတ် မရှိတော့တာ ဖြစ်ပါတယ်",
  "toast.reorderAddedOne": "ပစ္စည်း {count} ခု ခြင်းတောင်းထဲ ထည့်ပြီးပါပြီ",
  "toast.reorderAddedMany": "ပစ္စည်း {count} ခု ခြင်းတောင်းထဲ ထည့်ပြီးပါပြီ",
  "toast.reorderCappedOne": "ပစ္စည်း {count} ခုကို လက်ကျန်အတိုင်း ကန့်သတ်ထားပါတယ်",
  "toast.reorderCappedMany": "ပစ္စည်း {count} ခုကို လက်ကျန်အတိုင်း ကန့်သတ်ထားပါတယ်",
  "toast.reorderSkippedOne": "ပစ္စည်း {count} ခု မရနိုင်သဖြင့် ကျော်သွားပါတယ်",
  "toast.reorderSkippedMany": "ပစ္စည်း {count} ခု မရနိုင်သဖြင့် ကျော်သွားပါတယ်",
  "toast.orderCancelled": "အော်ဒါ ဖျက်သိမ်းပြီးပါပြီ။",
  "cancel.aria": "အော်ဒါ ဖျက်သိမ်းရန် အတည်ပြုပါ",
  "cancel.title": "အော်ဒါ ဖျက်သိမ်းမလား?",
  "cancel.body":
    "အော်ဒါ #{id} (စုစုပေါင်း {total}) ကို ဖျက်သိမ်းမှာ သေချာပါသလား?",
  "cancel.prepaidNote":
    "ဒီအော်ဒါသည် ငွေကြိုလွှဲထားပြီးသား ဖြစ်ပါသည်။ ငွေပြန်အမ်းရန် ဆိုင်ကို ဆက်သွယ်ပေးပါ — 09-666500045 · kkaunghtetzanthar@gmail.com",
  "cancel.keep": "မဖျက်တော့ပါ",
  "cancel.confirm": "ဖျက်သိမ်းမည်",
  "cancel.cancelling": "ဖျက်သိမ်းနေပါသည်…",

  "auth.intro":
    "နေ့စဉ်ဝတ် အဝတ်အစားများ",
  "auth.browseProducts": "ပစ္စည်းများ ကြည့်ရန်",
  "auth.browseAria": "shoppie — ပစ္စည်းများ ကြည့်ရန်",
  "auth.loginHeading": "ဝင်ရောက်ရန်",
  "auth.registerHeading": "အကောင့်ဖွင့်ရန်",
  "auth.panelWelcomeBack": "ပြန်လာတာ ကြိုဆိုပါတယ်!",
  "auth.panelHaveAccount": "အကောင့် ရှိပြီးသားလား?",
  "auth.panelLoginButton": "ဝင်ရောက်ရန်",
  "auth.panelHello": "မင်္ဂလာပါ၊ ကြိုဆိုပါတယ်!",
  "auth.panelNoAccount": "အကောင့် မရှိသေးဘူးလား?",
  "auth.panelRegisterButton": "အကောင့်ဖွင့်ရန်",
  "auth.email": "Email",
  "auth.password": "စကားဝှက်",
  "auth.name": "အမည်",
  "auth.phoneOptional": "ဖုန်း (မထည့်လည်း ရပါတယ်)",
  "auth.showPassword": "စကားဝှက် ပြရန်",
  "auth.hidePassword": "စကားဝှက် ဖျောက်ရန်",
  "auth.forgotPassword": "စကားဝှက် မေ့နေပါသလား?",
  "auth.logIn": "ဝင်ရောက်ရန်",
  "auth.loggingIn": "ဝင်ရောက်နေပါတယ်…",
  "auth.register": "အကောင့်ဖွင့်ရန်",
  "auth.creatingAccount": "အကောင့် ဖွင့်နေပါတယ်…",
  "auth.loginFailed": "ဝင်ရောက်ခြင်း မအောင်မြင်ပါ",
  "auth.wrongEmail": "ဒီ email နဲ့ အကောင့် မရှိပါ။ Email ပြန်စစ်ပါ၊ ဒါမှမဟုတ် အကောင့်ဖွင့်ပါ။",
  "auth.wrongPassword": "စကားဝှက် မှားနေပါတယ်။ ထပ်စမ်းပါ၊ ဒါမှမဟုတ် စကားဝှက် မေ့နေပါသလား ကို သုံးပါ။",
  "auth.registrationFailed": "အကောင့်ဖွင့်ခြင်း မအောင်မြင်ပါ",
  "toast.loggedIn": "ဝင်ရောက်ပြီးပါပြီ",
  "toast.accountCreated": "အကောင့် ဖွင့်ပြီးပါပြီ",
  "forgot.title": "စကားဝှက် မေ့နေပါသလား?",
  "forgot.body":
    "အကောင့်ဖွင့်တုန်းက သုံးခဲ့တဲ့ email ကို ထည့်ပေးပါ။ စကားဝှက်အသစ် ရွေးနိုင်မယ့် link ပို့ပေးပါမည်။",
  "forgot.send": "Reset link ပို့ရန်",
  "forgot.sending": "ပို့နေပါတယ်…",
  "forgot.sentTitle": "Email ကို စစ်ကြည့်ပါ",
  "forgot.sentBody":
    "ဒီ email နဲ့ အကောင့် ရှိပါက reset link ပို့ထားပါပြီ — ၁ နာရီအတွင်း သက်တမ်းကုန်ပြီး တစ်ကြိမ်သာ သုံးနိုင်ပါတယ်။",
  "auth.backToLogin": "ဝင်ရောက်ရန် စာမျက်နှာသို့ ပြန်ရန်",
  "reset.expiredTitle": "ဒီ reset link က သက်တမ်းကုန်သွားပြီ သို့မဟုတ် သုံးပြီးသား ဖြစ်ပါတယ်",
  "reset.expiredBody":
    "Reset link များသည် တစ်ကြိမ်သာ သုံးနိုင်ပြီး ၁ နာရီကြာရင် သက်တမ်းကုန်ပါတယ်။ အသစ် တောင်းပြီး ထပ်ကြိုးစားကြည့်ပါ။",
  "reset.requestNew": "Reset link အသစ် တောင်းရန်",
  "reset.doneTitle": "စကားဝှက် ပြောင်းပြီးပါပြီ",
  "reset.doneBody": "စကားဝှက်အသစ်နဲ့ အခု ဝင်ရောက်နိုင်ပါပြီ။",
  "reset.title": "စကားဝှက်အသစ် ရွေးပါ",
  "reset.newPassword": "စကားဝှက်အသစ်",
  "reset.confirmPassword": "စကားဝှက်အသစ် အတည်ပြုရန်",
  "reset.save": "စကားဝှက် ပြောင်းရန်",
  "reset.saving": "သိမ်းနေပါတယ်…",
  "reset.tooShort": "စကားဝှက်သည် အနည်းဆုံး စာလုံး ၈ လုံး ရှိရပါမည်",
  "reset.mismatch": "စကားဝှက်များ မကိုက်ညီပါ",
  "reset.expiredError":
    "ဒီ reset link က သက်တမ်းကုန်သွားပြီ သို့မဟုတ် သုံးပြီးသား ဖြစ်ပါတယ်။ အသစ် တောင်းပေးပါ။",

  "notFound.titleA": "ဒီ page က ",
  "notFound.titleAccent": "ပျောက်နေပါတယ်။",
  "notFound.body": "ရှာနေတဲ့ page မရှိတော့ပါ — link မှားနေတာ ဖြစ်နိုင်ပါတယ်။",
  "notFound.backHome": "ပင်မစာမျက်နှာသို့ ပြန်ရန်",
  "error.eyebrow": "Oops",
  "error.titleA": "တစ်ခုခု ",
  "error.titleAccent": "မှားသွားပါတယ်။",
  "error.body": "ခဏစောင့်ပြီး ထပ်စမ်းကြည့်ပါ။",
  "error.tryAgain": "ထပ်စမ်းကြည့်ရန်",
};

const dictionaries: Record<Lang, Record<TranslationKey, string>> = {
  en,
  my,
};

export type TranslateFn = (
  key: TranslationKey,
  vars?: Record<string, string | number>,
) => string;

function translate(
  lang: Lang,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = dictionaries[lang][key] ?? en[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

type LanguageContextValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TranslateFn;
};

/** Fallback when no provider is mounted (error.tsx safety): English,
 * setLang is a no-op — never throw. */
const fallbackValue: LanguageContextValue = {
  lang: "en",
  setLang: () => {},
  t: (key, vars) => translate("en", key, vars),
};

const LanguageContext =
  createContext<LanguageContextValue>(fallbackValue);

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Start at "en" to match SSR; the saved choice applies on mount.
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "my" || saved === "en") setLangState(saved);
    } catch {
      // Blocked storage — stay in English for this visit.
    }
  }, []);

  // Mirror the language onto <html> for assistive tech + the
  // Myanmar headline font override in globals.css.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode / full storage: the toggle still works for
      // this visit, it just won't persist.
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
    }),
    [lang, setLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
