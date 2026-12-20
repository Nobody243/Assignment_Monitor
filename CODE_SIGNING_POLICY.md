# Code signing policy

Assignment Monitor's Windows releases are **not code-signed at the moment**. A free certificate from the SignPath Foundation was applied for and declined (20 November 2026): the programme asks for more public visibility than a new student project has. The project may apply again later. If signing is ever switched on, this file will say so and the release notes will carry a line saying the files are signed.

Because of this, Windows SmartScreen shows "Windows protected your PC" the first time an installer is run. Click **More info**, then **Run anyway**.

## How to check what you downloaded

- Releases are built by GitHub Actions directly from the source code in this repository on a version tag. The workflow is public (`.github/workflows/build.yml`).
- Each release has an `AssignmentMonitor-Setup.exe.sha256` file next to the installer. In PowerShell, `Get-FileHash AssignmentMonitor-Setup.exe` must print the same value.
- Or build the same installer yourself from source (`python build_desktop.py`).

## Team roles

| Role | Who |
| --- | --- |
| Committers and reviewers | [Nobody243](https://github.com/Nobody243) |
| Approvers | [Nobody243](https://github.com/Nobody243) |

## Privacy policy

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

In practice: the app connects only to the Bahria University portal (`cms.bahria.edu.pk`, `lms.bahria.edu.pk`) to do what the user asked it to do, and, if the user leaves the option enabled, to `api.github.com` to check for a newer release. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md) for details.
