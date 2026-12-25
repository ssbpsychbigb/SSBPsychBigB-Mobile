# BIGB Mobile — Web parity plan

Source checked on 21 Dec 2026:

- Web: `SSBPsychBigB-Frontend` branch `feature/new-design`, latest `2b6b8d2` (15 Dec) and the design commit before it, `e17ed40` (11 Dec).
- Backend: `SSBPsychBigB-Backend` branch `feature/new-design`, latest `4de488e` (15 Dec). Voice and universal search were already on this backend before those two commits.
- Mobile: this repo, branch `Fix/Report-issues`.

This file is the work list for bringing web changes to the phone, including every 11 Dec design feature and every 15 Dec institute and course fix. Implement **one slice at a time**, in the order below. Tick the box and add a line to the progress log when a slice is usable.

Section 7 is the client note. Use it when a web item stays off the phone. Each skipped item has a reason a client can read.

Web and backend stay the API contract. Do not invent a second course, feed, profile, or notification model. Same `/api/v1/...` paths, same Bearer token pattern as the rest of the app.

This plan **replaces** the older mobile lock that said course create, course studio, institute revenue, and course announcements stay web-only. Those learner and institute phone flows are now in scope. Admin moderation stays admin-web only.

Related older trackers, still valid for what they already shipped:

- [`LEARNING.md`](./LEARNING.md) — student catalogue, player, checkout, certificates
- [`ASSESSMENTS.md`](./ASSESSMENTS.md) — student tests
- [`COMMUNITY.md`](./COMMUNITY.md) — clubs
- [`SOCIAL-MEDIA.md`](./SOCIAL-MEDIA.md) — feed, chat, reels, stories

---

## 0. Progress log

Update this section after each slice.

| Slice | Status |
|---|---|
| 1. Subject list and signup copy | Done 21 Dec 2026. Phone V2207: signup copy, grouped subjects, optional institute logo, Learn category groups, Film and media filter, readable course labels, student edit profile. Local catalogue has no Academics course, so that filter is empty. Educator Technology was selected on signup and not submitted. Student home chip is on Workspace, which this student menu does not open. iPhone was not available. |
| 2. Course page: announcements, unpublished access, GST | Done 21 Dec 2026. Phone V2207: enrolled Lighting for Film showed due announcements and hid a future scheduled post. After a temporary unpublish, My learning hid the course, last opened still opened it, and the off-catalogue banner kept Continue. Paid Camera Basics showed GST-included copy and an 18% split of ₹199. Staff Buy hide was not opened on this student account. iPhone was not available. The my-learning API still lists published courses only. |
| 3. Public institute and educator profiles | Done 21 Dec 2026. Phone V2207: Retest Film Studio showed Courses and Faculty, Aryan showed taught courses, affiliations, and Teaching portfolio with Learners. Institute and educator profiles hid Defence and officer readiness. A student profile still showed Defence. Cover and profile photos open a full-screen viewer with double-tap zoom and swipe-to-close. iPhone was not available. |
| 4. Feed posts the phone cannot show yet | Done 21 Dec 2026. Phone V2207: poll card showed Morning 100%, Your vote, Evening 0%, 1 vote, Ends 28 Dec. Reshare of Aryan’s FRI post showed Reshared from Aryan and the original photo. Ask Mentor question PPDTtips posted, a reply was marked Best answer, and the card changed to Answered. Achievement showed Recommended, board 18SSBAllahabad, 21 Dec 2026, and Pending. Local feed had no poll created on web, so the vote was on the poll created from the phone. iPhone was not available. |
| 5. Post as the institute | Done 21 Dec 2026. Phone V2207: linked account chose Post as Milan Institute, composer preview showed Milan Institute with the Institute badge, and the feed card showed Milan Institute · Institute for Slice5AsInstitute. Poll composer also showed Post as personal and Post as Milan Institute. This session was not an institute-role account, so the locked “Posts as …” state was not opened. An unlinked account was not switched on this phone. iPhone was not available. |
| 6. Notifications for institute applications | Done 21 Dec 2026. Phone V2207: Notifications showed the Applications chip. This account had no institute application notice, so the filter showed the empty copy for join requests, course approvals, instructor assignment, and enrollments. Manage notifications showed Applications and alerts. A follow notice still opened Aryan’s profile. Institute or educator hrefs open Workspace until slices 15 to 17 add the desk screens. iPhone was not available. |
| 7. Workspace switcher | Done 21 Dec 2026. Phone V2207: linked account switched personal to Milan Institute and back. You tab and composer followed the active workspace name. Feed header stays brand-only, with no workspace badge. Switch workspace lives on the You tab, matching the web Me menu. Institute switch opened the educator institute desk, then personal returned to the feed. Your profiles listed the personal profile and Milan Institute as HR Manager. Avatar initials sit in the center of the circle on the tab bar, You profile, composer, feed cards, and workspace sheet. This account had no pending hire invite. A student with one identity was not switched on this phone. iPhone was not available. |
| 8. My Space desk, shortcuts, and drafts | Done 21 Dec 2026. Phone V2207: personal workspace opened My Space from the feed strip and from You → My Space. The desk showed shortcuts, the onboarding reminder, mission 0/2, live notifications, officer readiness, and NDA recommended courses. With no saved date the countdown offered Set exam date; after saving 15 Jun 2027 it showed 176 days. Draft Slice8DraftPublish was saved from Feed, opened from Drafts, and published; Drafts then emptied and the post appeared on Feed. Switching to Milan Institute hid the feed strip and opened the educator institute desk, not the learner mission desk. Shortcut labels stayed fully readable on this 720-wide phone. iPhone was not available. |
| 9. Saved library | Done 21 Dec 2026. Phone V2207: saved the news story Global leaders meet in Paris and the course SSB Psychology — Intro to OLQs, then found both in Saved. All, Posts, Clips, News, and Courses tabs, search, and sort worked. Posts tab kept the full post card for Slice8DraftPublish. News opened the reader. Courses opened course detail. You → Saved opened the library; You → Wishlist and Learn heart opened the Courses tab. Tab labels stayed fully readable on this 720-wide phone. iPhone was not available. |
| 10. Search: posts and communities | Done 21 Dec 2026. Phone V2207: Feed search for Psychology showed the course SSB Psychology — Intro to OLQs and the club Psychology Lab; tapping the club opened Psychology Lab. Posts search for Slice8 opened Slice8DraftPublish. Recent searches kept Psychology and Slice8 on the phone, and tapping Psychology ran the search again. People search for Aryan still listed matching members. All, People, Posts, Courses, Communities, and Institutes labels stayed fully readable on this 720-wide phone. iPhone was not available. |
| 11. AI Mentor suggestions and course panel | Done 21 Dec 2026. Phone V2207: Mentor empty state loaded NDA server suggestions, including What is the NDA eligibility in short?, and the welcome line used the saved subject NDA. Tapping that suggestion returned a reply and follow-up chips. Course SSB Psychology — Intro to OLQs showed Ask Mentor; Ask opened the center Mentor tab with Asking about that course, a course reply, and follow-ups. Returning with the Mentor tab cleared the course subtitle. Suggestion chips and Ask Mentor stayed fully readable on this 720-wide phone. Guest fallback to local prompts was not opened on this phone. iPhone was not available. |
| 12. Share sheet | Done 21 Dec 2026. Phone V2207: Feed share on Slice8DraftPublish opened the in-app sheet with recent chats, Copy link, and More apps. Opening called share with record false. Copy link showed Link copied and then recorded the share; the feed count moved from 0 to 1. Sending to a recent chat put Shared a post on BIGB into that thread. Club Psychology Lab share opened the same sheet. Chat Report / Block listed the web reasons, including Fake achievement and Copyright, and Cancel left the thread open. Reshare stayed on the post card. More apps was not opened on this phone. Report was not submitted. iPhone was not available. |
| 13. News article top stories, Following, and tags | Done 22 Dec 2026. Phone V2207: Feed → News showed Latest, For You, Following, and Explore. Following opened Global leaders meet in Paris. Under that article, Top stories listed US announces new trade tariffs, and tapping it opened that story. Trending #markets showed Stories tagged #markets and opened the tariffs story. Explore opened after a sideways swipe of the tab rail. More to read stayed in the reader; this story’s related items were already in Top stories, so the second list did not repeat them. iPhone was not available. |
| 14. Community voice rooms | Done 25 Dec 2026. Phone V2207 as Milan Edu Mob and web as Milan Marakana both joined PIQ review live. Both sides showed 2 inside. Phone mute showed Muted on web; phone unmute showed Listening on web. Web unmute made the phone show “Milan Marakana is speaking”. Web mute showed Muted on the phone. Web sent a photo and the phone chat showed Chat photo while the room stayed LIVE. Web leave dropped the phone count to 1 and showed Milan Marakana left. Phone leave returned to Communities and the room showed Quiet. iPhone was not available. USB reverse of the voice ports is still required on this phone. |
| 15. Institute workspace | Done 25 Dec 2026. Phone V2207: Milan Institute owner opened You → Workspace. Desk showed Courses 7, Students 7, Drafts 1, Pending 1. Settings approval was on; owner turned it off, Action log showed publish policy update by Milan Institute, then owner turned approval back on. Revenue showed Collected ₹5,747, Orders 3, and paid invoices including SSB Psychology — Intro to OLQs. iPhone was not available. |
| 16. Course studio | Done 25 Dec 2026. Phone V2207: educator Milan Edu Mob switched to Milan Mob Institute, created Slice16PhoneStudio as Institute, uploaded a cover, added section Intro and a reading lesson, and submitted. Status became In review. Learn search for Slice16PhoneStudio showed 0 courses. Milan Mob Institute owner opened the course, tapped Accept and publish, and the status became Published. Student Milan Marakana searched Learn, found Slice16PhoneStudio, and enrolled. The scheduled announcement Slice16LaterNote stayed hidden with “No announcements yet from the educator.” This educator is linked to Milan Mob Institute, not Milan Institute. iPhone was not available. |
| 17. Educator home | Done 25 Dec 2026. Phone V2207: personal educator Workspace showed Welcome, Milan, Status Educator, Active 1, Pending 1, 1 pending invite, and unanswered question Slice17NeedAnswer from Milan Marakana on Slice16PhoneStudio. Tapping the question opened Communication, which listed the same unanswered row and the scheduled announcement. Collaborations showed Milan Institute as Pending. iPhone was not available. |
| 18. Club hub, member presence, and club analytics | Done 25 Dec 2026. Phone V2207: Community showed Recent club activity, including FRI from test Milan ins community, and tapping it opened that club. Your clubs and Discover stayed on the same page. Psychology Lab → Members showed Milan Marakana as Online. test Milan ins community → Analytics showed Members 6, posts in 30 days 1, and the other pulse tiles. iPhone was not available. |

---

## 1. Rules for every slice

Do:

- Match the web behavior, then fit it to the phone. Do not copy desktop layout, sidebars, or CSS.
- Reuse existing screens, `Screen`, toasts, and API clients.
- Keep guest browse where the student app already allows it. Posting, enrolling, saving, and workspace actions need login.
- After each slice: `yarn typecheck`. Verify the slice on a device the way a real user would.
- If the backend response is missing a field the phone needs, note it here. Do not silently invent a local-only rule.

Do not:

- Build admin pages: approvals queue, staff, broadcasts, news CMS, bug reports, platform settings.
- Copy web malware or infected helper files (`init`, secret-scan workflows, hidden start scripts).
- Start the backend from this plan. The backend is already running separately.
- Rebuild features the phone already has. Section 2 is the do-not-rebuild list.
- Ship the full desktop course builder, video pipeline, or assessment grading desk as a squeezed web page. Slice 16 is a phone course studio. Assessment create and grading stay out of this plan; see section 4.

---

## 2. Already on mobile — do not rebuild

These were checked in the app. A later slice may add a missing piece, but do not replace the working screen.

| Area | What already works |
|---|---|
| Auth gates | Splash, welcome, login, register, OTP, under review, rejected, resubmit, onboarding |
| Feed | Timeline, text and photo compose, drafts inside the composer, like, comment, follow, save, report, hashtags, trash and 30-day restore |
| Feed photos | Tap a feed or club photo to open the full-screen viewer, including swipe across photos. Chat photos use the same viewer |
| Stories | Day Brief strip, compose, viewer, drawing, music, trim |
| Reels | Explore, player, compose |
| Messages | Inbox, thread, report and block |
| Notifications | Inbox, filters, time groups |
| News | Hub from the feed header, article reader, save, share, “More to read” |
| AI Mentor | Center tab chat |
| Learn | Catalogue, filters, course detail, syllabus, preview, free enroll, paid checkout, my learning, lesson player, wishlist, reviews, Q&A, tests on a course, certificates |
| Assessments | Student catalogue, attempt, result, history, bookmarks, weak topics, leaderboard |
| Community | Discover, create, join, club feed, Q&A compose, files, events, news, members, club chat, settings. Comment replies already work in the comment sheet |
| Profile | Public profile: About, Defence, Journey, Achievements, Activity. Officer readiness is on the public profile. Edit profile with photo, banner, privacy |
| Learn extras | Learning paths, certificates, public certificate verify |
| News hub | Breaking, Latest, For You, Explore, categories. Top stories load in the hub |
| Search | People, courses, institutes |
| Institute team | Join code, hire, accept or reject join, leave, resign |
| Educator | Collaborations, Enter an institute, switch back to the freelancer brand |
| Workspace entry | Profile menu opens the role home for institute, educator, or student |

---

## 3. Do on mobile

Each item says who it is for, what the phone does today, and what to build.

### Slice 1 — Subject list and signup copy

Who: new students, educators, mentors, institutes. Also Learn filters and educator profile edit.

Today: signup and Learn still treat BIGB as defence-exam only. Categories are NDA, CDS, AFCAT, SSB, CAPF, Agniveer, INET, Other. Join copy says “Aspirant” and “Defence Officer, verified mentor from the forces”. Institute logo is required. Educator edit still shows Defence prep and a single exam goal.

Build:

- [x] Shared subject list: Academics, Languages, Technology, Design, Film and media, Business, Other, plus the defence exams.
- [x] Learn filters: general categories and defence exams as two groups. Entry, service, and subject filters only after a defence exam is chosen.
- [x] Course cards show the readable category name, not a raw code.
- [x] Signup copy: student can learn any subject; institute is an academy or organisation; “Defence Officer” becomes “Mentor”, defence background optional.
- [x] Educator signup asks for subjects they teach. Backend already rejects an empty list with that wording.
- [x] Institute logo optional, matching the backend.
- [x] Edit profile: educators pick several subjects they teach; Education label becomes Qualifications; hide Defence prep for educators and institutes.
- [x] Student home chip can show a non-defence subject without saying “Preparing for” a defence exam when the goal is a general category.

Web reference: `exam-goals.ts`, `register-join-types.ts`, `CourseCataloguePage.tsx`, `EditProfilePage.tsx`. Backend accepts the new subject codes on signup, educator hire, course create, and profile update.

### Slice 2 — Course page: announcements, unpublished access, GST

Who: students and guests on a course. Staff controls belong in slice 16.

Today: course detail has syllabus, tests, progress, reviews, and Q&A. It has no announcements. Status type has no `unpublished`. A missing course only says the listing may be unpublished. Checkout does not say GST is included.

Build:

- [x] Load `GET /courses/:idOrSlug/announcements` on course detail. Show only announcements that are already due. Future scheduled posts stay hidden; the backend already filters them.
- [x] Add `unpublished` to the mobile course status type.
- [x] If the course is off the catalogue: enrolled students keep lessons, progress, certificates, and announcements. New enroll and checkout stay closed. Say that in plain words.
- [x] My Learning must still open an unpublished course the student already joined. If the list API hides it, keep a path from the notification or the last opened course, and record the API gap here.
- [x] Paid course and checkout copy: one-time purchase, GST included in the price.
- [x] If the signed-in user manages the course, do not show Buy or Enroll. Show a short note that they manage it. Full manage actions are slice 16.

API gap: `GET /courses/my-learning` still skips a course whose status is not `published`. Course notifications already open `/learn/courses/:slug`. The phone also keeps the last opened enrolled course on My learning so the student can reopen it.

Web reference: `CourseDetailPage.tsx`, `CourseAnnouncementsPanel.tsx`. Backend: learner announcements, unpublished access, GST-inclusive price.

### Slice 3 — Public institute and educator profiles

Who: anyone opening a profile.

Today: public profile shows About, Defence, Journey, Achievements, Activity. No Courses tab, no Faculty tab, no affiliations. Officer readiness and defence snapshot still show for every role.

Build:

- [x] Institute profile: Courses (published courses of that institute) and Faculty (`GET /profile/:username/faculty`: name, photo, role, published courses). No emails or permissions.
- [x] Educator profile: Courses taught by that educator.
- [x] About for institute and educator: organisation or qualifications, location, subjects, languages. Hide the defence snapshot for those roles.
- [x] Show educator affiliations: institute name, handle, role title.
- [x] Educator portfolio wording: teaching portfolio, learners. Keep mentor wording for mentors.
- [x] Hide officer readiness for institutes and educators.
- [x] Cover photo opens the existing full-screen viewer. Profile photo opens the same viewer. Both support zoom and swipe-to-close.

Web reference: `ProfilePage.tsx`, `ProfileAsideCards.tsx`, `MentorPortfolioPanel.tsx`. Backend: faculty list, affiliations, `examGoals` on the public profile.

### Slice 4 — Feed posts the phone cannot show yet

Who: every feed and club reader.

Done on the phone in Slice 4. Cards show poll votes, Ask Mentor and Answered, achievement board, and a reshared original. Composer can create poll, question, and achievement. The asker can mark a best answer.

Build:

- [x] Show poll options and vote. Use `POST /posts/:postId/poll/vote`. The day-brief poll vote is a different API and must not be reused here. Show results after voting, same as web.
- [x] Show question posts, including Ask Mentor when that flag is set.
- [x] Show achievement posts, including the board name.
- [x] Show a reshared post: “Reshared from …”, original text and media, or an unavailable note if the original is gone.
- [x] Reshare action with an optional caption. Same reshare API as web.
- [x] Composer can create poll, question, and achievement, not only text and photos. Video posts stay with the existing media rules if the phone already supports them; do not add a second video stack.
- [x] On a question post, the asker can mark one top-level reply as the best answer. Show that mark on the card and in comments. Use the existing accept-answer API.
- [x] Institute-authored posts already arrive with the institute name and logo in `author`. Confirm the card shows that identity after slice 5 as well.

Web reference: `PostCard.tsx`, `FeedComposer.tsx`. Do this before slice 5 so institute posts and richer posts are readable on the phone.

### Slice 5 — Post as the institute

Who: institute accounts, and educators or staff linked to one or more institutes. Students are unchanged.

Today: composer always posts as the person. There is no institute choice. Backend now stores `postedAs` and returns the institute name and logo on the card.

Build:

- [x] Institute account always posts as the institute.
- [x] Linked educator or admin can choose personal, or one of the institutes they may enter. This works even while their personal profile is active.
- [x] Send `postedAsInstitute` and, when needed, `postedAsInstituteId`.
- [x] Composer preview shows the institute name and logo before posting.
- [x] A person who is not linked to that institute cannot post as it. Show the server error.

Web reference: `FeedComposer.tsx`. Backend: `postedAsInstitute`, `postedAsInstituteId`.

### Slice 6 — Notifications for institute applications

Who: institute staff, educators, and anyone who receives an institute event.

Today: notification kinds are follow, like, comment, reply, mention, share, broadcast, reminder, course, assessment, moderation, group. There is no `institute` kind and no Applications group.

Build:

- [x] Accept kind `institute` and hrefs that point at team, course review, enrollments, or educator collaborations.
- [x] Applications group or filter, labeled for join requests, course approval, instructor assignment, and enrollments.
- [x] Tap opens the matching mobile screen from slices 7, 15, 16, or 17. Until that screen exists, open the closest existing workspace screen and do not crash.
- [x] Preference label can say Applications and alerts.

Web reference: `notification-display.ts`, `NotificationsPage.tsx`. Backend added the institute notification kind and join/approval/enrollment notices.

### Slice 7 — Workspace switcher

Who: an account with a personal profile plus one or more institute memberships. Hidden when there is only one workspace. Students with one identity see no switcher.

Today: profile menu can open Workspace, and an educator can Enter an institute or switch to the freelancer brand. There is no list of all workspaces, and the header can mix personal name with institute branding.

Build:

- [x] List personal workspace and each enterable institute workspace, with name, photo, and role line.
- [x] Switch uses the existing `switchProfile` API.
- [x] After switch, institute workspace opens the institute home. Personal workspace opens the feed or the educator home, matching web destinations.
- [x] Profile and composer use the active workspace name and photo. Feed header stays brand-only.
- [x] Your profiles screen: personal profile, institute staff profiles, and pending hire invites.

Web reference: `WorkspaceSwitcher.tsx`, `auth-routing.ts`, `UserProfilesPage.tsx`.

### Slice 8 — My Space desk, shortcuts, and drafts

Who: students. Institute users get the ops desk in slice 15, not learner missions.

Today: student workspace has mission, continue learning, a mentor shortcut, and a static “all caught up” alerts card. Drafts exist only inside the composer. Web My Space also has shortcuts, exam countdown, onboarding reminder, live recent notifications, officer readiness, and recommended courses. The feed has a small My Space strip with days to exam, mission count, and the course in progress.

Build:

- [x] Shortcut grid on the student workspace: My Learning, Practice, AI Mentor, Communities, Saved, Drafts, Messages, Profile.
- [x] Exam countdown from the saved attempt date. If no date is saved, offer a way to set it.
- [x] Onboarding reminder when the student skipped or left onboarding unfinished. They can open onboarding or hide the reminder for a few days.
- [x] Recent notifications from the live inbox, not the static caught-up sentence.
- [x] Officer readiness, with a path to the public profile. Hide this for educators and institutes, same as slice 3.
- [x] Recommended courses from the existing catalogue.
- [x] Feed strip for signed-in students: days to exam, mission progress, current course, opens My Space.
- [x] Drafts screen lists saved post drafts, opens one in the composer, and can delete it. Reuse the existing drafts API.
- [x] Institute accounts must not see the learner mission desk. They see slice 15.

Web reference: `MySpaceShortcuts.tsx`, `DraftsPage.tsx`, `StudentCommandDesk.tsx`, `PrepCountdownCard.tsx`, `OnboardingNudgeCard.tsx`, `FeedTodayStrip.tsx`.

### Slice 9 — Saved library

Who: signed-in users.

Today: Saved is posts and reels. News save works on the article, but saved news has no list. Course wishlist is a separate screen. Web Saved is one library: all, posts, clips, news, courses, with search and sort.

Build:

- [x] One Saved screen with those tabs.
- [x] Posts and clips keep the current bookmark list.
- [x] News tab lists saved articles and opens the reader.
- [x] Courses tab lists wishlist courses and opens course detail.
- [x] Search and sort inside the library.
- [x] Profile menu Saved opens this library. Wishlist can remain as a shortcut into the Courses tab.

Web reference: `BookmarksPage.tsx`, `saved-library.ts`. Use existing bookmark, news bookmark, and wishlist APIs. Do not add a new save model.

### Slice 10 — Search: posts and communities

Who: signed-in users and guests, same as current search if guest search already works.

Today: search has People, Courses, Institutes. Web universal search also has All, Posts, and Communities, plus recent searches.

Build:

- [x] Add All, Posts, and Communities.
- [x] Community hit opens the club. Post hit opens the post.
- [x] Keep recent searches on the device.
- [x] Use `GET /search` the same way web does. Do not keep three separate searches if the universal API already returns mixed hits.

Web reference: `SearchPage.tsx`. Backend: public search for people, posts, courses, communities, institutes.

### Slice 11 — AI Mentor suggestions and course panel

Who: students on Mentor, and students on a course page.

Today: Mentor empty state loads server suggestions for the student’s exam. Welcome uses saved subjects. After a reply, follow-up chips come from the chat API. Course detail has a compact Ask Mentor box that opens the center Mentor tab with that `courseId`. Local prompts stay as the fallback when suggestions fail.

Build:

- [x] Mentor empty state loads suggestions for the student’s exam or subject. Keep the local prompts only if the request fails.
- [x] Mentor welcome uses the student’s saved subjects, not a fixed NDA line.
- [x] After a reply, show the follow-up suggestions the chat API returns.
- [x] Course detail gets an Ask Mentor entry. Opening it starts Mentor with that `courseId`. A compact question box on the course page is enough. Do not paste the full desktop chat panel into the course page.
- [x] Mentor stays on the center tab. Do not add a second mentor product.

Web reference: `AiMentorPage.tsx`, `MentorSuggestionChips.tsx`, `CourseAiMentorPanel.tsx`.

### Slice 12 — Share sheet

Who: anyone sharing a post.

Today: share opens an in-app sheet first. Recent BIGB chats, copy link, and the phone share sheet are on that sheet. Opening asks the share API with `record: false`. The share is recorded after send, copy, or a finished phone share. Chat report reasons match web, and report still blocks the person.

Build:

- [x] In-app sheet first: send to a recent BIGB chat, copy the link, then the phone share sheet.
- [x] Opening the sheet asks the share API with `record: false`. Record the share only when the person actually sends or copies.
- [x] Keep the existing share API and the existing chat thread. Do not build a second messaging stack.
- [x] Reshare stays the feed action from slice 4, not a replacement for share.
- [x] Chat report reasons match web: spam, abuse, harassment, nudity, violence, fake achievement, copyright, other. Report still blocks the person.

Web reference: `ShareSheet.tsx`, `ReportBlockModal.tsx`. Phone share sheet already opens WhatsApp, Telegram, and the other installed apps. Do not rebuild those brand buttons. See section 7.

### Slice 13 — News article top stories, Following, and tags

Who: article readers and news hub readers.

Today: article has cover, body, save, share, and related stories. The hub has Latest, For You, Explore, and categories. Web also has top stories on the article, a Following tab, and trending tags.

Build:

- [x] Below the article, show top stories from `GET /news/top-stories`. The news hub already loads this list.
- [x] Keep the existing related “More to read” list.
- [x] News hub adds the Following tab. The type already includes it.
- [x] News hub shows live trending tags from `GET /news/trending`. Tapping a tag opens matching stories. The phone already has the trending request. It does not show the tags.
- [x] Do not add a desktop sidebar. Do not rebuild the article reader that was already redesigned.
- [x] Do not add the web house-ad cards, demo stories, or mock weather. See section 7.

Web reference: `NewsArticleAside.tsx`, `NewsArticlePage.tsx`.

### Slice 14 — Community voice rooms

Who: signed-in members on the Communities tab. This is an 11 Dec feature. It is in scope. The phone does not have it today.

Today: Communities has clubs, feed, Q&A, files, events, news, and members. There is no Live Channels list and no voice room. Web shows always-on rooms on Communities, then a full room screen. Backend rooms are a fixed list: title, blurb, exam, host, open or private, live count. Audio uses mediasoup on the same chat socket.

Build:

- [x] Live Channels list on the Communities tab: room title, host, exam, short blurb, open or private, and how many people are inside.
- [x] These rooms are the fixed study circles from the backend. They are not rooms created inside one club. Users cannot create a new room. The plus control only explains that rooms stay on.
- [x] Signed-out people can see the list. Opening a room asks them to log in, then return to that room.
- [x] Open room button: Join the voice chat. Private room button: Request to join. On the current backend, private only means sign in first. After login, a signed-in person can enter. Do not invent an approval queue.
- [x] Room screen: live mark, people count, room info, people inside, mute and unmute, leave, and who is muted.
- [x] Speaking state: the person talking is highlighted, and the room names who is speaking.
- [x] Live audio both ways, using the existing mediasoup events: join, create transport, connect, produce, consume, resume, mute, leave.
- [x] Network badge: connecting, stable, fair, weak, or offline.
- [x] Join and leave notice, and a short sound when someone joins or leaves.
- [x] Room chat while inside: join with `voice:chat-join`, send with `voice:chat`, unread count, and a short sound for a new message. Text, photo, and file. Upload the file with the existing chat upload, then show the attachment in the chat.
- [x] On the phone, room chat opens as a sheet. Do not copy the desktop side rail.
- [x] Microphone permission, and a clear error if the voice server reports not ready.
- [x] Leaving the screen, going back, or the app going away leaves the room so the live count drops.
- [x] `/voice` on web only redirects to Communities. The phone opens Communities. Do not add a second voice home.

This is the largest student slice. It needs a React Native WebRTC path that can talk to the existing mediasoup server. The web client uses `mediasoup-client`. The phone needs the native equivalent. Do not invent a second voice protocol. A native rebuild is required. Note that rebuild in the progress log.

Web reference: `CommunityLiveChannels.tsx`, `CommunityVoiceRoomPage.tsx`, `useVoiceSession.ts`, `useVoiceChannelChat.ts`, `voice.socket.ts`. Backend: `GET /voice/rooms`, socket `voice:*`.

### Slice 15 — Institute workspace

Who: institute owner, and staff whose active workspace is the institute. Permissions follow the active profile.

Today: institute home covers join code, hire, join requests, leave, and resign. It does not show course counts, revenue, approval policy, audit log, custom roles, or assigned courses.

Build:

- [x] Institute home becomes an ops desk: course count, published count, enrolled students, drafts and pending review, pending join requests, pending course reviews.
- [x] Links from that desk to team, courses, students, and revenue.
- [x] Settings: require approval before an educator course goes live. Only the owner can change it. Missing server flag counts as on, same as backend.
- [x] Action log: approvals, faculty revoke, instructor assignment, publish policy. Show actor and time.
- [x] Team list shows courses assigned to each member.
- [x] Custom roles: start from Admin, Course manager, Instructor, or Support, or edit permissions. Denied actions show the server forbidden message.
- [x] Revenue: collected amount, GST split, order count, per-course sales, invoice rows. Say prices include GST, payouts are manual, refunds are not enabled. Do not build a CSV export on the phone; the on-screen list is enough.
- [x] Hire flow asks for subjects they teach, using the slice 1 subject list.
- [x] Staff without a permission do not see that action.

Web reference: `InstituteOpsDesk.tsx`, `InstituteRevenuePage.tsx`, `InstituteSettingsPage.tsx`, `InstituteTeamPage.tsx`, `InstituteCourseApprovalCard.tsx`, `InstituteAuditCard.tsx`, `InstituteCustomRolesPanel.tsx`. Backend: publish policy, audit, revenue, team courses, role packs.

### Slice 16 — Course studio

Who: educators, and institute staff with course permission. Students never see create.

Today: Learn says create-course is never shown. There is no studio client.

Build a phone studio, not a copy of the desktop wizard:

- [x] My courses list with status: draft, pending review, published, unpublished.
- [x] Create and edit: title, description, category from slice 1, price, cover, sections, lessons. Lesson video upload uses the same studio upload API as web.
- [x] Educator linked to an institute chooses Personal or Institute. Default Institute.
- [x] Institute create is hidden without create permission.
- [x] Publish. If the institute requires approval, the course stays in review and off the catalogue. It cannot be submitted again until Accept or Reject.
- [x] Institute reviewer: Accept publishes, Reject returns it to draft. Both notify the instructor through the existing backend.
- [x] Unpublish and republish. Unpublish hides the course from the catalogue and blocks new enroll. Enrolled students keep access, which slice 2 already shows.
- [x] Assign instructor: institute owner or live faculty.
- [x] Communication screen, only after the course is live: post an announcement now, or schedule it. List scheduled and sent items. Show unanswered questions for that course.
- [x] Students list for an institute course: enrolled learners, and counts the API already returns. No CSV.
- [x] Pending review courses stay read-only until a decision.

Web reference: `CreatorCourseListPage.tsx`, `CreateCoursePage.tsx`, `CreatorCourseEditPage.tsx`, `CourseCommsPage.tsx`, `AssignFacultyCard.tsx`, `StudioEnrollmentsPage.tsx`. Backend: `/courses/studio/*`, approve, reject, instructor, publish policy, scheduled announcements.

### Slice 17 — Educator home

Who: approved freelancer educators on their personal brand.

Today: educator home is the collaborations inbox. Web educator dashboard also shows pending invites, active collaborations, unanswered course questions, and inactive learners.

Build:

- [x] Pending invite count and active collaboration count, with a path into Collaborations.
- [x] Unanswered course questions, opening the course communication screen from slice 16.
- [x] Inactive learners list from the existing path API, if that API returns rows for this educator.
- [x] Shortcuts to My courses, Collaborations, and Communities.

Web reference: `EducatorDashboardPage.tsx`.

### Slice 18 — Club hub, member presence, and club analytics

Who: anyone browsing Communities, and club moderators.

Today: Communities shows discover, search, and my clubs. Club home has feed, Q&A, files, events, news, about, members, requests, settings, and club chat. Web Communities also shows recent posts from joined clubs. Member rows on web show who is online. Moderators have an Analytics room. The phone stores the analytics permission and never opens the screen. Q&A best answer is slice 4.

Build this after slice 14, before institute work:

- [x] Communities shows a recent-activity list from joined clubs, using the existing club feed API. Tapping a post opens that club or the post.
- [x] Keep discover and my clubs. Do not copy the desktop side rail.
- [x] Club members show an online mark, using the same chat presence the inbox already uses.
- [x] Moderators with analytics permission get an Analytics room: members, new members in 7 days, posts in 7 and 30 days, questions, announcements, resources, upcoming events. Use `GET /communities/:slug/analytics`.
- [x] Club discussion on the phone stays the existing feed card plus comment sheet. Replies, likes, and the photo viewer already work. Share uses slice 12. Do not build the desktop discussion board as a second club page.

Web reference: `CommunitiesPage.tsx`, `CommunityHubAside.tsx`, `useCommunityActivityFeed.ts`, `useCommunityPresence.ts`, `CommunityAnalyticsPanel.tsx`, `CommunityDiscussionBoard.tsx`.

---

## 4. Do not do on mobile

The short list is here. Section 7 is the client wording for each skip.

| Item | Why |
|---|---|
| Admin dashboard, user moderation, course approve queue, news CMS, staff, mail, broadcasts, bug reports, feed reports, admin trash | Admin web only. Phone users are not the platform operators. |
| News editor redirect `/news/:id/edit` | That path only sends an admin to the news CMS. |
| Desktop layout: sidebars, hover cards, focus traps, CSS, design-system page | Copy the behavior, not the web chrome. |
| CSV export of students or revenue | Phone shows the list. File export stays on web. |
| Refunds, payouts, subscriptions, cart, offline DRM | Backend does not offer these as a working product flow. Revenue page must say refunds are not enabled. |
| Assessment studio: create test, edit, grade inbox, analytics | Student tests are already on the phone. Create and grading stay on web. |
| Webcam proctoring and AI scoring | Not in the assessment product. |
| News house ads, demo stories, mock weather | Sample content, not live BIGB data. |
| Help placeholder page | Web Help has no real guide yet. |
| Separate WhatsApp, Telegram, Facebook, X, and mail buttons | The phone share sheet already opens the installed apps. |
| Desktop voice chat side rail | Phone uses a chat sheet. |
| Creating a new voice room | Web does not create rooms either. The list is fixed. |
| A private-room approval queue | Backend does not have one. |
| A second API or a second course model | Web and backend remain the contract. |
| Copying `init`, `security-audit`, or any secret-scan workflow into the app | Those files are not product features. |
| Rebuilding News hub, Mentor tab, hashtag feed, trash, stories, onboarding, profile edit, feed photo viewer, club chat, institute join and leave | Already on the phone. |

---

## 5. Order and done checks

Do slices in number order. Slices 1 to 6 are what a student notices first. Slices 7 to 14 are the rest of the student and community web work, including the 11 Dec voice rooms. Slice 18 follows slice 14. Slices 15 to 17 are institute and educator phone work, and they depend on slices 1, 2, 6, and 7.

A slice is done only when:

1. The boxes in that slice are ticked.
2. `yarn typecheck` passes.
3. The main path was tried on a device: the role who uses it can finish the action, and a student who should not see a staff control does not see it.
4. The progress log names the slice and the date.

Suggested device checks, one line each:

- Slice 1: register as educator with Technology; Learn filter Academics shows a non-defence course.
- Slice 2: enrolled student sees a due announcement, does not see a future one, and can still open an unpublished course.
- Slice 3: open an institute profile, see Faculty and Courses.
- Slice 4: vote on a poll created on web; reshare a post; asker marks a best answer.
- Slice 5: linked educator posts as the institute; feed shows the institute name.
- Slice 6: institute account sees a join or course-review notification under Applications.
- Slice 7: switch personal to institute and back; You tab and composer follow the active workspace. Feed header stays brand-only.
- Slice 8: open My Space, see the exam countdown, then open a saved draft from Drafts and publish it.
- Slice 9: save a news story and a course, then find both in Saved.
- Slice 10: search a club name and open it.
- Slice 11: Mentor shows server suggestions; course page opens Mentor for that course.
- Slice 12: share a post into an existing chat, and copy the link.
- Slice 13: article shows another story to open; hub Following tab and a trending tag both open stories.
- Slice 14: two phones join PIQ review live, hear each other, mute works, room chat sends a photo, leave drops the live count.
- Slice 15: owner turns approval on, sees the action in the log, and sees a paid order on Revenue.
- Slice 16: educator submits a course, institute accepts it, student sees it on Learn. Schedule an announcement and confirm the student does not see it before the time.
- Slice 17: educator home shows a pending invite and an unanswered question.
- Slice 18: Communities shows a recent club post; a moderator opens club analytics.

---

## 6. API map

Use these. Add client methods next to the existing feature API files.

| Slice | API |
|---|---|
| 1 | Existing register, onboarding, `PATCH /profile/me`, `GET /courses` with the new category values |
| 2 | `GET /courses/:idOrSlug/announcements`, course detail status `unpublished` |
| 3 | `GET /profile/:username/faculty`, `GET /courses?instituteId=` or `instructorId=` |
| 4 | `POST /posts`, `POST /posts/:postId/poll/vote`, `POST /posts/:postId/reshare`, `POST /posts/:postId/accept-answer` |
| 5 | Post create with `postedAsInstitute` and `postedAsInstituteId` |
| 6 | `GET /notifications` including kind `institute` |
| 7 | Existing profile switch, auth me profiles |
| 8 | Daily mission, my learning, notifications inbox, profile readiness, `GET /posts/drafts`, save, delete |
| 9 | Existing bookmarks, news bookmark, `GET /courses/wishlist` |
| 10 | `GET /search` |
| 11 | `GET /ai/mentor/suggestions`, `POST /ai/mentor/chat` with `courseId` |
| 12 | `POST /posts/:postId/share` with `record: false` on open, then record on send or copy. Chat send. Chat report reasons |
| 13 | `GET /news/top-stories`, `GET /news?tab=following`, `GET /news/trending` |
| 14 | `GET /voice/rooms`. Socket: `voice:join`, `voice:leave`, `voice:mute`, transport and produce events, `voice:chat-join`, `voice:chat`. File upload `POST /chat/uploads` |
| 15 | Studio course list, publish policy, institute audit, team, `GET /payments/studio/revenue` |
| 16 | `/courses/studio`, approve, reject, instructor, studio announcements, enrollments |
| 17 | Unanswered questions inbox, collaborations already on the educator screens |
| 18 | Club feed for activity, chat presence, `GET /communities/:slug/analytics` |

If a path above differs from the running backend, follow the backend route file and correct this table in the same slice.

---

## 7. Client note — what stays off the phone

Use this when the client asks why a web item is not in the mobile app. Each line is the reason.

**Admin work stays on admin web.** Approvals, user moderation, news writing, staff, mail, broadcasts, bug reports, and admin trash are operator tools. A student, educator, or institute on the phone should not run the platform. The public news `/news/:id/edit` link only opens that admin editor.

**Desktop layout stays on the computer.** Sidebars, hover cards, and the wide course wizard need a large screen and a mouse. The phone gets the same action in a screen that fits the hand. Course create and edit are still planned, as a phone studio in slice 16.

**CSV export stays on web.** An institute can read students and revenue on the phone. Downloading a spreadsheet is a desk task, and a phone file is easy to lose or share by mistake.

**Refunds, payouts, subscriptions, cart, and offline download are not live.** The backend does not run these as a finished product. The phone must not pretend they work. Revenue copy will say payouts are manual and refunds are not enabled.

**Assessment create and grading stay on web.** Students already take tests on the phone. Writing a paper, grading long answers, and studio analytics need a large review screen. Webcam checking and automatic scoring are not part of the current test product.

**News ads, demo stories, and mock weather stay off.** The web article rail shows stock-photo sponsor cards. The web hub can fall back to sample stories and sample tags when the news API is empty. Weather on the web hub is sample data, not a live weather service. The phone will show real published stories only.

**Help is not a real page yet.** Web Help only says guides will come later. Building an empty Help screen on the phone would not help a user.

**Brand share buttons are not rebuilt.** On the phone, Share already opens WhatsApp, Telegram, and the other apps the person has installed. The new sheet adds BIGB chat and copy link, then uses that phone share sheet.

**Voice rooms are on the phone plan.** They fit a phone: mic, listen, mute, chat. Two web details stay different. Room chat opens as a sheet, because a phone cannot keep a side column open. A private room currently only asks the person to sign in. The backend has no separate approval list, so the phone will not invent one. Nobody can create a new voice room on web or on the phone. The six rooms are fixed by the server.

**Club discussion stays the phone comment sheet.** Web opens a wide discussion board for one post. The phone already opens the same post, replies, likes, and photos in the comment sheet and photo viewer. Copying the desktop board would give members two club pages for one conversation.

**Sample and internal pages stay off.** The design-system page, the crash test page, and infected helper files are not product features.

**My learning can hide an unpublished course.** The list API still returns published courses only. Enrolled students keep access. The phone opens that course from a course notification or from the last opened course on My learning.

---

## 8. Checked inventory

This is the check against web `e17ed40` (11 Dec), web `2b6b8d2` (15 Dec), and the live web routes a student or institute can open. If a row says a slice, that slice is the phone work. If a row says section 7, it stays off the phone with the client reason above.

### 11 Dec design commit

| Web item | Phone today | Plan |
|---|---|---|
| Live Channels on Communities | Done on mobile in Slice 14 | Slice 14 |
| Voice room: join, audio, mute, leave, people, speaking | Done on mobile in Slice 14. Phone and web joined together on 25 Dec | Slice 14 |
| Voice network badge, join and leave notice, join sound | Stable badge showed after join. Leave dropped the live count | Slice 14 |
| Voice room chat, photo, file, unread, message sound | Text send stayed in the room. Web photo arrived on the phone on 25 Dec | Slice 14 |
| Private room login gate | Private rooms are listed. Signed-out return was not opened on this phone | Slice 14 |
| My Space shortcuts | Done on mobile in Slice 8 | Slice 8 |
| My Space countdown, onboarding reminder, alerts, readiness, recommended courses | Done on mobile in Slice 8 | Slice 8 |
| Feed My Space strip | Done on mobile in Slice 8 | Slice 8 |
| Saved library: posts, clips, news, courses, search, sort | Done on mobile in Slice 9 | Slice 9 |
| Drafts page | Done on mobile in Slice 8 | Slice 8 |
| Universal search posts and communities | Done on mobile in Slice 10 | Slice 10 |
| Mentor suggestions, subject welcome, follow-up chips | Done on mobile in Slice 11 | Slice 11 |
| Course mentor panel | Done on mobile in Slice 11 | Slice 11 |
| Share sheet: chat, copy, record only after share | Done on mobile in Slice 12 | Slice 12 |
| Chat report reasons | Done on mobile in Slice 12 | Slice 12 |
| News article top stories | Done on mobile in Slice 13 | Slice 13 |
| Club discussion: replies, share, photo open | Done on mobile in Slice 12 for share. Replies and photo viewer already work | Slice 12 for share. Section 7 for the desktop board |
| Feed photo open | Already on the phone | Do not rebuild |

### 15 Dec institute and course commit

| Web item | Phone today | Plan |
|---|---|---|
| Subject list and signup copy | Done on mobile in Slice 1 | Slice 1 |
| Course announcements, unpublished access, GST copy | Done on mobile in Slice 2 | Slice 2 |
| Institute and educator public Courses and Faculty | Done on mobile in Slice 3 | Slice 3 |
| Poll, question, achievement, reshare | Done on mobile in Slice 4 | Slice 4 |
| Post as the institute | Done on mobile in Slice 5 | Slice 5 |
| Institute notifications | Done on mobile in Slice 6 | Slice 6 |
| Workspace switcher | Done on mobile in Slice 7 | Slice 7 |
| Institute ops desk, revenue, policy, audit, roles | Done on mobile in Slice 15. Owner approval, action log, and paid Revenue were tried on 25 Dec | Slice 15 |
| Course studio, review, instructor, scheduled announcements | Done on mobile in Slice 16. Accept, student Learn, and a hidden scheduled announcement were tried on 25 Dec | Slice 16 |
| Educator home questions and inactive learners | Done on mobile in Slice 17. Pending invite and unanswered question showed on 25 Dec | Slice 17 |
| Feed and club photo lightbox | Already on the phone | Do not rebuild |

### Other live web features checked so a later slice is not surprised

| Web item | Phone today | Plan |
|---|---|---|
| Communities activity stream | Done on mobile in Slice 18 | Slice 18 |
| Member online mark | Done on mobile in Slice 18 | Slice 18 |
| Club analytics | Done on mobile in Slice 18 | Slice 18 |
| Mark best Q&A answer | Done on mobile in Slice 4 | Slice 4 |
| News Following tab and trending tags | Done on mobile in Slice 13 | Slice 13 |
| Club chat | Already on the phone | Do not rebuild |
| Learning paths, certificates, certificate verify | Already on the phone | Do not rebuild |
| News CMS, admin pages, Help placeholder, mock weather, house ads | Not for the phone | Section 7 |
