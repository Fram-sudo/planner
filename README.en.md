<div align="center">

<img src="app/icone-512.png" width="96" alt="">

# Planner

**A planner where every day you show up opens a flower.**

Your events, tasks, notes and habits, on your computer and your phone.<br>
It works without internet and syncs as soon as you're back online.

[**Install**](#install) · [Sync](#sync-your-devices) · [Français](README.md)

<img src="docs/planner-en.webp" width="900" alt="The planner on a computer and a phone">

</div>

## The cherry tree

The home page has a cherry tree by a lake. On January 1st it is bare. Each day you move forward, a flower opens: a task or habit ticked, a note, progress on a goal, something added, or a past appointment. Birthdays and public holidays don't count. By December you can see your whole year at a glance.

<div align="center"><img src="docs/cerisier.webp" width="760" alt="The cherry tree at sunset, petals falling"></div>

The scene follows real life: the sun sets at your city's time, it rains when it rains outside, the moon has the right phase and the lantern lights up at night.

<div align="center"><img src="docs/annee.webp" width="760" alt="The same tree in January, April, July and December"></div>

## Day to day

- **Write the way you talk.** "Dentist Tuesday 14:30", "Read 3 times a week", "Shopping: milk, pasta, eggs": the planner tells a task, an event, a habit, a goal or a note apart, in French or English, and files it. If it gets one wrong, fix it with a tap and it remembers.
- **A note on anything**, with a checklist if you like.
- **Week, month, year.** Drag an event to move it.
- **Notes** with checkboxes, bold and headings.
- **Your own menus.** Types, areas, repeats, reminders: add yours, remove the others, with any colour and icon you like.
- **Nothing goes by mistake.** Deleting takes two confirmations, and the bin keeps everything for 30 days.
- **Habits and goals**, with a review at the end of the week.
- **Your country's public holidays.** They follow your city, with 207 countries and territories to pick from. You can use two at once.
- **A home page your way.** Drag the blocks around, hide the ones you don't need, and arrange your areas and habits.
- **Notifications on Android**, on the morning of busy days and before your appointments. You choose which ones.
- **The weather** in your city, hour by hour.
- **Glass like macOS 27**, clearer or more tinted, as you set it.
- **In French or English.**

## Install

| Your device | What you need |
|:--|:--|
| CachyOS, Arch | [Planner-linux.pkg.tar.xz](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.pkg.tar.xz), then `sudo pacman -U Planner-linux.pkg.tar.xz` |
| Debian, Ubuntu, Mint | [Planner-linux.deb](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.deb), then `sudo apt install ./Planner-linux.deb` |
| Other Linux | [Planner-linux.AppImage](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-linux.AppImage), then `chmod +x` and run it |
| Windows 10 and 11 | [Planner-windows.exe](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-windows.exe). It isn't signed, so Windows warns you: **More info**, then **Run anyway** |
| Android 8 and later | [Planner-android.apk](https://github.com/Fram-sudo/planner/releases/latest/download/Planner-android.apk) |
| iPhone, iPad | Open [fram-sudo.github.io/planner](https://fram-sudo.github.io/planner/) in Safari, tap **Share**, then **Add to Home Screen**, and start from the icon |

On iPhone, do use the icon: in a plain tab, iOS may erase your data after a few days.

## Update

The desktop and Android apps look for a new version once a day and offer to install it. To check yourself: **Settings > About > Check for updates**, then **Install**. Your data stays. On Linux, your password is needed to install. The web app updates itself.

## Notifications, on Android

In **Settings > Notifications**, turn on **On this phone**. You get a morning summary on days when you have something, and a reminder ahead of time for events that have one. Choose what notifies you by area, or event by event with **Notify me**. They arrive even when the planner is closed. Things you add on another device count once you have opened the planner on your phone.

## Sync your devices

Everything stays on your device until you decide otherwise.

- **With MEGA, everywhere.** Settings > Sync > MEGA, on each device. Everything lives in a single file, `Planner/planner.json.gz`, that all your devices read and update. A free account used only for this is best: your password isn't kept, but the session stays on the device and can reach the whole account.
- **With a folder, between computers.** Settings > Sync > A folder on this computer, inside Google Drive, MEGAsync or Syncthing. Linux and Windows app only. With MEGAsync, pick the `Planner` folder at the root of your account and your phones will share it.
- **With a file, by hand.** Settings > Backup > Export, then Import on the other device. The file is merged, nothing gets overwritten.

Changed the same thing on two devices? Both changes are kept. If it is exactly the same field, the latest one wins.

## Your data

- No Planner account, no ads, no tracking.
- Everything is stored on your device. If you link MEGA, a copy goes to **your** account, end-to-end encrypted by MEGA.
- The file in a synced folder is not encrypted by the planner, so Google can read it if you put it in Google Drive.
- The weather comes from [Open-Meteo](https://open-meteo.com/), which only gets your city's name and position.

## Tinker

```bash
git clone https://github.com/Fram-sudo/planner && cd planner
npm run web                       # the web app on http://localhost:8080
npm test                          # tests
cd pc && npm install && npm start # the desktop app
```

## Licence

[MIT](LICENSE). Made by **Framana**. MEGA sync uses [megajs](https://github.com/qgustavor/mega), weather by [Open-Meteo](https://open-meteo.com/).

Public holidays (`app/feries.js`) come from [date-holidays](https://github.com/commenthol/date-holidays), based on Wikipedia. That file is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
