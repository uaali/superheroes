// Campaign settings. If the target changes, also change private.target_amount() with a NEW migration (npm run db:new).
export const TARGET = 5000;
export const BRICK = 100; // one brick in the wall = KSh 100
export const PAYBILL = "797559";
export const ACCOUNT = "CHAMPION";
export const HELP_PHONE = "0720 474747";
export const HELP_LINK = "https://wa.me/254720474747";
// Parents sign in with phone + PIN. Supabase needs an email, so we derive one. No mail is ever sent to it.
export const PHONE_EMAIL_DOMAIN = "phone.example.com";
