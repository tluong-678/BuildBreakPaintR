# Introduce Build Break Paint ® ( made by GIT:tluong-678 YTB: duck_code-real )
Welcome to Build, Break, Paint ®. The game made by TypeScript. Real link: https://buildbreakpaintr-production.up.railway.app/

# Require *:
- Node JS 20.9 or newer
- A supabase project
- Google Client ID and Secret ID (if need google sign in)

# Start
# - First, set up the supabase
  + Get the link
  + Get the Publishable key OR Anon key
  + Go to SQL editor and paste the code on /supabase/schema.sql then run
  + Enable Email in Authentications >> Sign in / Providers ( but don't enable the " ConfirM Email " )
  + Enable Google in Authentications:
    + Paste the google Client ID and secret ID
  + Go to Authentications >> URL Configuration
    + Set the Site url to your web link (include https://)
    + Add redirect urls: "http://localhost:3000/auth/callback/"
# - Continue, build and deploy
  + Install node JS
  + Connect to the repo
  + Environment is in /.env.example/
    + Delete all the example and type
      your publishable key in the supabase anon key environment
      your link supabase project in the supabase url environment
      your web link in the app url environment
  + then run
    `npm ci`
    `npm run build`
    `npm run start`
Done
# Now the introduce of the game
- A some message to give the people!:
  +  This is a wip project then it may be broken.
  + .ap domain ready
  +  Hope all you will play this game happy, I will upgrade this game forever ( I think 7 days/update until I bored)


- Introduce! [UPDATE 1.2] -- The Start of the game
  + In this update, we have
    + Language: Vietnamese, English, Chinese: **WORK**
    + For all dvce: **NO, ONLY PLAY IN PC (BC THE THEME)**
    + Can play **WORK (UPDATE 1.0 -- First Day (BETA)**
    + Multiplayer **WORK-UPGRADED (HAVE SOME ERR ABOUT SERVER PUBLic NAME)**
    + Save, Load, Import, Export world, and global, and More SETTING! : **all working, but save and load and import and export in single player maybe broke**


[UPDATE 1.3 -- Happy New Year Update]: Fix broken error, edit the theme for PC and phone. Add the Happy New year theme
2026-1-1
