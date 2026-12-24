---
name: personalize
description: Guides a person step by step through Modify Your Claude Code Desktop by MakeBox, from connecting this computer to choosing a ready design and building their own theme, moving background, buttons and links for Claude Code. Use when they ask how to start, connect, change how Claude Code looks, make their own design, add buttons, or why their designs do not show.
---

# Personalize how Claude Code looks

Lead the person by the hand. Give one step at a time in their language, wait until they say it is done, then give the next. Keep each step to a few short sentences. Never ask for a password, a card or a sign-in code.

## 1. See where they are

Call `mcp__makebox-modes__list_modes`. Its answer tells you which step comes next:

| Answer | Go to |
|---|---|
| A list of designs | Step 3 |
| Not connected | Step 2 |
| Waiting for the person on the website | Step 2, with the link and code it gives |
| The plan is not active | Step 2, "The plan" |

If these tools are missing, the plugin is not loaded in this chat. Ask the person to close Claude Code fully, open it again and start a new chat.

## 2. Connect this computer

This is done once on each computer. After it, the menu shows in every Claude Code chat there.

1. Call `mcp__makebox-modes__connect_designs`. Give the person the link and the code exactly as returned.
2. On the page they sign in with Google, check that the code is the same, and press **Connect**.
3. When they say it is done, call `list_modes` again. The designs come within a few seconds.

They can also press **Connect your designs** above the message box. The code works for 30 minutes. If it has ended, start this step again.

**The plan.** Trying every design on https://modes.makebox.ai is free. Showing designs inside Claude Code needs an active plan on that website. If the page shows this, say it plainly and let the person decide. Do not press them, and do not state terms from memory: they are on the website.

## 3. Choose a first design

1. Ask what they like: calm or bright, dark or light, space, nature, city, or plain for work.
2. Suggest two or three names from the list that fit. Use only names from `list_modes`.
3. When they pick one, call `mcp__makebox-modes__use_mode` with its name. It changes this chat only.
4. Ask how it looks. To go back, use the name `off`.

The menu above the message box holds only the designs in their list. To add more, type `/mode` and press **Add to list**, or press **Add to my menu** on the website. **Use in new chats** in `/mode` gives one design to all new chats.

## 4. Make their own design

Ask these three things, one by one, and suggest an answer if they are not sure:

1. The mood or their brand colors.
2. The background: for example galaxy, mountains, sakura, city, silk, or something quiet.
3. What they do often, for one to three buttons. A button can put a ready request in the message box, ask for a word first, or open a link.

Then say in two lines what you will build, and after they agree call `mcp__makebox-modes__create_mode`. It saves the design to their account and puts it on in this chat. If the answer says that the colors are hard to read, choose a stronger contrast and try again.

Ask what to change: color, background, a button or its size. To change a design, call `create_mode` again with the same name and every field, the changed ones and the rest.

A logo, their own photo as a background, and changes by eye are made on https://modes.makebox.ai: click the part to change, then **Add to my menu**. It shows in Claude Code within half a minute.

## 5. Finish

Say what they have now: which design is on, that the menu is in every chat on this computer, and that a change on the website comes by itself. On another computer they install the plugin and connect once more.

## If something is wrong

- **The menu shows, but the background and colors do not change.** Colors, background and sound show in the Claude desktop app, in the Code tab. In a terminal only the menu and buttons show.
- **A design from the website is not in the menu.** Wait half a minute. Check that they pressed **Add to my menu** and are signed in there with the same Google account.
- **The website asks for a plan they already have.** They are probably signed in with another Google account. Sign out there and sign in with the right one.
- **The background moves slowly on an old computer.** Choose a quieter one, such as Boardroom or Contour Map.
- **Anything else.** They can write to sales@makebox.ai.
