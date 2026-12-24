# Modify Your Claude Code Desktop by MakeBox

Customize how Claude Code looks in the Claude desktop app. Choose from 39 ready themes with moving backgrounds, or create your own: colors, background, sound, logo, and your own buttons and links above the message box. Each chat can have its own look.

**This plugin is a mod: it loads its own code inside Claude Code.** That code draws the backgrounds, the row above the message box and the `/mode` pane, and adds four tools. To turn it off, disable the plugin under `/plugin`.

## What you can do

- **Change the look in one click.** Black hole, galaxy, neon city, mountains, sakura, rainy window, New Year, plain designs for work, and more.
- **Create your own design.** Pick brand colors, a background, your logo and a font, or just tell Claude what you want.
- **Add your own buttons.** A button puts a ready request in the message box, asks you for a word first, or opens your link. You always press Enter yourself.
- **Live blocks.** A design can show prices above the message box, for any coin traded for dollars and for the S&P 500, Tesla, Nvidia and a few more shares, or the days left to the New Year.
- **A real chart as the background.** Pick a coin or a share and a span of 24 hours, 48 hours or a month. The background draws the real price and keeps drawing as it moves. Two more names from your live blocks get small charts in the corners. A button above the message box changes the span.
- Prices and charts are for a quick look only: they can be late or wrong, and they are not financial advice.
- **Edit on a website, see it in Claude.** A design you add or change on the website shows in the menu within half a minute.
- **A different look for each chat,** or one look for all new chats.

## Start

1. Add the plugin, then open a chat in the Code tab of the Claude desktop app.
2. Press **Connect your designs** above the message box. Open the link, sign in, check the code and press **Connect**. You do this once on each computer.
3. Pick a design in the menu above the message box.

Not sure where to begin? Ask Claude: "Help me set up my desktop theme". The included guide leads you step by step.

To install from GitHub, type this in Claude Code in the terminal:

```
/plugin install makebox-modes --marketplace russol07/makebox-modes-plugin
```

You need Claude Code 2.1.287 or later in the terminal, or 2.1.286 or later in the desktop app.

## Ask Claude

- "Help me set up my desktop theme."
- "Turn on Golden Ocean in this chat."
- "Make me a calm green design with a button that sums up the chat and a link to my shop."
- "Go back to Claude's own look."

Type `/mode` to see all designs, choose which ones are in the menu, or use one in every new chat.

## Account and plan

Trying every design on [the website](https://modes.makebox.ai) is free. Showing designs in Claude Code, the ready ones and your own, needs an account and a paid plan. The plans are on the website. When the plan ends, Claude goes back to its own look and your designs stay in your account.

## What the tools can change

- `list_modes` only reads the names of your designs.
- `connect_designs` asks our website for a code and gives you the link. Nothing is connected until you agree there.
- `use_mode` changes the look of the current chat, or turns it off.
- `create_mode` saves a new design to your account, or replaces your design with the same name, and puts it on in the current chat.

No tool deletes anything, sends messages, publishes, or spends money.

## How it works inside

- The four tools above are the plugin's own. It answers those calls itself and sees no calls of other tools.
- `/mode` is the plugin's own command. The plugin reads only what you type after it, and sees no other commands.
- It draws three things: the background, the row above the message box and the `/mode` pane.
- A button of a design only puts its text in the message box. The plugin never sends it and never reads what is already there.
- It runs no programs, reads no files and no environment variables, and downloads no code. All backgrounds are inside the plugin.
- Prices and charts come from the same address, modes.makebox.ai, about once a minute, and only while the design in the chat shows them. The plugin sends only the short names of the coins and shares in that design, nothing about you or your chat.
- What comes from the website is checked field by field as a design: colors, names, texts and https links. Anything else is dropped.

## Data and privacy

- The plugin does not read your messages, files or chat history.
- It uses the internet only after you press Connect. It then talks to one address, modes.makebox.ai, which belongs to us. It sends and gets your designs, your list and a connection key, and looks for changes about every 15 seconds while Claude Code is open.
- The website keeps the email of your Google account, your designs and your connected computers until you delete your account data there. Backup copies are removed within 14 days.
- Designs are plain settings, never code. They cannot change what Claude does.
- You can disconnect at any time in `/mode` or on the website.

[Privacy Policy](https://modes.makebox.ai/privacy) · [Terms](https://makebox.ai/terms)

## If something does not work

- **No menu above the message box:** close Claude Code fully and open it again.
- **The menu is there, but the background is not:** colors, background and sound show in the Claude desktop app, in the Code tab. The menu and buttons also work in the terminal and VS Code.
- **A design from the website is missing:** wait half a minute, and check that you use the same Google account.

Write to sales@makebox.ai and we will help.

Modify Your Claude Code Desktop by MakeBox is an independent product. It is not made, endorsed or sponsored by Anthropic. Some backgrounds are adapted from Paper Shaders, see NOTICE.
