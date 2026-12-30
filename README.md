# Introduce Build Break Paint ® ( made by GIT:tluong-678 YTB: duck_code-real )
Welcome to Build, Break, Paint ®. The game made by TypeScript. Real link: https://buildbreakpaintr-production.up.railway.app/ and
https://www.bbpr.ap.vn/

# Require *:
- Node JS 20.9 or newer
- A supabase project
- Google Client ID and Secret ID (if need google sign in)

# Start
# - First, set up the supabase
  + Get the link
  + Get the Publishable key OR Anon key
  + Go to SQL editor and paste the code on /supabase/schema.sql then run
  + Re-run this schema after updating the game to enable profiles, friend requests, and private messages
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
In Multiplayer, use the Friends panel to add friends by username, accept requests, and join an online friend's room. Room links include the room name so friends can join the same room. Private chats are available from friend cards and have an inbox with unread indicators and on-screen notifications while playing multiplayer. PC/Mobile mode can be changed from the title screen or in-game.
# Now the introduce of the game
- A some message to give the people!:
  +  This is a wip project then it may be broken.
  + .ap domain ready
  +  Hope all you will play this game happy, I will upgrade this game forever ( I think 7 days/update until I bored)


