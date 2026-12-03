import { REPO_URL } from "../lib/release.jsx";

export const LINKS = {
  repo: REPO_URL,
  issues: `${REPO_URL}/issues`,
  releases: `${REPO_URL}/releases`,
  readmeSource: `${REPO_URL}/blob/main/README.md#run-from-source`,
  privacy: `${REPO_URL}/blob/main/PRIVACY.md`,
  security: `${REPO_URL}/blob/main/SECURITY.md`,
  signing: `${REPO_URL}/blob/main/CODE_SIGNING_POLICY.md`,
  thirdParty: `${REPO_URL}/blob/main/THIRD_PARTY_LICENSES.md`,
  license: `${REPO_URL}/blob/main/LICENSE`,
  changelog: `${REPO_URL}/blob/main/CHANGELOG.md`,
};

export const TOUR = [
  { spot: [21.9, 10.5, 75.8, 27.1], title: "Today at a glance", text: "Next deadline, attendance, CGPA and what is overdue." },
  { spot: [21.9, 39.6, 47.7, 29.8], title: "Your week", text: "Classes and deadlines on one grid." },
  { spot: [70.9, 39.5, 26.6, 29.3], title: "Due today", text: "The urgent one, with Upload right there." },
  { spot: [70.9, 71, 26.6, 29], title: "Needs attention", text: "Overdue work and low attendance. Empty when all is well." },
  { spot: [21.9, 71.5, 47.7, 22.5], title: "Deadline load", text: "See a crowded fortnight before you are in it." },
];

export const FEATURES = [
  { title: "Catches extended deadlines", text: "When a teacher moves a date, you are told.", datestr: { now: "4 October 2026 - 11:50 am", was: "13 September 2026-11:55 am" } },
  { title: "Reminds you out loud", text: "Spoken and on screen, every hour while something is due today." },
  { title: "Watches your attendance", text: "How many classes you can still miss in each course.", list: [["Under minimum", "needs 10 h present"], ["At risk", "can miss 1 h"], ["On track", "can miss 6 h"]] },
  { title: "Carries your seating plan", text: "Date, room and seat for every paper, with a countdown." },
  { title: "Keeps your GPA", text: "Every semester's grades, and a what-if calculator." },
  { title: "Collects lecture notes", text: "Tick the files you want; they download into course folders." },
  { title: "Draws your timetable", text: "A clean week, saved as PNG, JPG or PDF." },
  { title: "Reaches your phone and inbox", text: "Scan a code to pair your phone, or link your email." },
  { title: "Runs by itself", text: "Checks in the background, even with the window closed." },
  { title: "Checks with the PC off", text: "Optional cloud checks from your own GitHub account." },
];

export const STEPS = [
  { title: "Install", text: "No administrator password needed." },
  { title: "Sign in once", text: "Enrollment number, CMS password, campus." },
  { title: "Let it run", text: "It checks on its own and tells you what changed." },
];

export const SHOT_V = "199";
export const shot = (id, theme) => `/assets/shot-${id}-${theme}.png?v=${SHOT_V}`;

export const SCREENS = [
  { id: "dashboard", label: "Home", caption: "Home: the next deadline with a countdown, your week, what needs attention, the deadline load and your standing." },
  { id: "assignments", label: "Assignments", caption: "Assignments: to do, overdue and submitted at a glance, extension history, marks, files, and Upload, Replace or Delete when the portal allows it." },
  { id: "attendance", label: "Attendance", caption: "Attendance: every course's hours, the margin to the 75% rule, and the class-by-class record." },
  { id: "exams", label: "Exams", caption: "Exams: the seating plan with room, row and seat, and a countdown to each paper." },
  { id: "results", label: "Results", caption: "Results: every semester's grades, GPA and CGPA, and the calculator: pick the grades you expect, set a target CGPA, try other grades in a past semester." },
  { id: "timetable", label: "Timetable", caption: "Timetable: the week as a clean grid, a colour per course, today and the current time marked; save it as PNG, JPG or PDF." },
  { id: "lectures", label: "Lectures", caption: "Lectures: every course's notes by week; tick files and download them into course / week folders." },
  { id: "announcements", label: "Announcements", caption: "Announcements: every course's notices in one feed, newest first." },
  { id: "settings", label: "Settings", caption: "Settings: profile, appearance, notifications, tracking, background and cloud checks, data and files, activity and updates." },
];

export const PRIVACY_CARDS = [
  { title: "Encrypted on your PC", text: "Windows protects your password. Only your account can read it." },
  { title: "No server of ours", text: "It talks to the portal, plus the alerts and updates you turn on. No analytics." },
  { title: "Open source", text: "MIT licensed and built in public." },
];

export { FAQ } from "./faq.js";

export const WHAT_INSTALLER_DOES = [
  ["Installs for your user", "No administrator password."],
  ["Adds shortcuts", "Start Menu, and Desktop if you like."],
  ["Opens the app", "Sign in with your enrollment, password and campus."],
  ["Creates background checks", "Only if you tick \"Check automatically\"."],
];

export const UNINSTALL_STEPS = [
  "Closes the app.",
  "Removes the scheduled tasks and Startup entry.",
  "Deletes the program and shortcuts.",
  "Asks whether to delete your saved sign-in and data too.",
  "If cloud checks are on, offers to turn them off.",
];
