# EdReportsIn

Review recorded video for visible activity including sports, exercise, and
everyday physical tasks. The app creates timestamped draft notes and exports
them as a plain-text report.

## Run on Windows

For 64-bit Windows 10 or 11, download [EdReportsIn.exe](./EdReportsIn.exe) or follow [Build from source](#build-from-source)
to create the executable.

## Run on Mac

EdReportsIn requires **macOS Sonoma 14 or newer**. Connect to the internet for first-time setup.

1. Download [EdReportsIn-Mac.zip](./EdReportsIn-Mac.zip). If GitHub shows a file preview, click **Download raw file**.
2. Open **Finder > Downloads**. Double-click the ZIP to extract **EdReportsIn**. If you already see the extracted app, go to the next step.
3. Drag **EdReportsIn** into **Applications** in the Finder sidebar. Open **Applications** and double-click **EdReportsIn**.
4. Wait for the review page to open in your browser. The first launch downloads the runtime. Keep the launcher open while you work. If the browser tab closes, click **Open review** in the launcher.
5. Choose a recording and click **Analyze video**. On first use, click **Download analysis engine** when prompted (about 3.5 GB on Mac). When setup finishes, click **Analyze video** again.

**If macOS blocks the first launch**, follow Apple's steps for opening an unsigned app you trust. [Apple's instructions](https://support.apple.com/guide/mac-help/mh40616/mac)

**Next time**, open **Finder > Applications > EdReportsIn**. The app reuses the downloaded model. Before clicking **Quit** in the launcher, choose **Save review** in the browser if you want to resume your work later.

To build the Mac ZIP from source, run `python3 tools/build_mac.py EdReportsIn-Mac.zip`.

## Analyze a video

1. Start the Windows executable or Mac launcher. The review interface opens
   in your browser. You can minimize the launcher window while it runs.
2. Connect an SD card or external drive before starting EdReportsIn. Under **SD cards and external drives**, click **Open** beside its name. The file picker starts on that drive. If you insert the card later, click **Refresh drives**. You can also choose a local recording or a ZIP file. EdReportsIn unpacks the video locally before playback or AVI conversion. If the ZIP contains several videos, select one and click **Open recording**. Password-protected recordings must be unlocked first. Selecting an AVI automatically starts conversion. Keep the SD card connected until the preview opens. If conversion fails, the selected filename stays visible and **Convert AVI to MP4** retries it. First use downloads FFmpeg. Conversion runs on your computer and opens the H.264 copy automatically. Choose **Save MP4 copy** to keep it. The source AVI stays intact. To reopen a saved review made this way, select the original AVI and convert it again. Use an H.264 MP4 if your browser can't play the
   original file.
3. Open **Claimant details**. Choose **Male claimant**, **Female claimant**,
   or **Unspecified**, and enter any clothing details you know.
4. Click **Analyze video**. If prompted, click **Download analysis engine**
   or **Update vision model**. When setup finishes, click **Analyze video**
   again.
5. To focus on someone, pause the video before analysis, choose **Select person in current frame**, and click their torso in the still image. Analysis continues across unclear segments using the same reference. Open Review tools to inspect those time ranges.
6. Choose **Export draft** for timestamped activity notes without confirming each segment. Unresolved segments appear separately as time ranges. For optional corrections or a confirmed-only report, expand **Review tools**. Click a timestamp to replay from two seconds before the note. Use **Confirm**, **Edit**, or **Dismiss**. Confirm an edited note to include it in **Export confirmed notes**.
   **Replay segment** plays the selected note from its start to its end. **Confirm & next** (C) confirms the selected draft and plays the next visible draft with a lead-in.
7. To record a missed movement, pause at its start and choose **Add missed action**. Seek to the end, choose **Use playback time for end**, describe the visible action, and choose **Add and confirm**. During playback, press **I** at the start and **O** at the end to enter the description. The timeline and text export track notes confirmed as written, confirmed after editing, and added by the reviewer. Reviewer-added actions can overlap an existing note.
8. **Stop** pauses analysis after the last completed segment. **Save review** downloads a local review file containing notes, decisions, settings, playback position, and the reference frame if selected. To resume after closing the app, choose the original recording and **Open saved review**. Save again after making changes.

## First run and model updates

First setup downloads about 5 GB on Windows or 3.5 GB on Mac and needs
additional disk space during extraction. The app saves these files in
`%LOCALAPPDATA%\VideoActivityReview` on Windows or
`~/Library/Application Support/VideoActivityReview` on Mac and reuses them.
It prompts again if the required model changes or the saved files are missing. Updating
from the original model downloads the replacement model and reuses the
existing engine.

After setup, analysis can run offline. The source footage stays on your
computer. No separate Node.js or Ollama installation is needed.

## Review the results

Action comments use chronological, past-tense surveillance prose. For MP4 and MOV files, date headings prefer the embedded QuickTime camera creation date and its recorded offset. When only the movie creation date exists, the export identifies it as the time basis (an edited clip may have an export date). Each heading retains the elapsed clip range for replay. Clips without a readable embedded date use elapsed time alone.

The app looks for lifting, carrying, pushing, pulling, walking, running,
jumping, climbing, bending, kneeling, squatting, reaching, exercise, sports,
cycling, swimming, manual work, and other visible physical activity.

Detailed review samples 18 chronological frames per four-second segment so brief movements are easier
to see. Choose **Faster overview** for eight-second segments and fewer model calls.
Both modes look for sitting down, standing up, straightening, turning, stepping,
shifting weight, and visible head, arm, hand, and leg movements. Each segment gets a concise description of the visible action, its phases, and any objects involved. The model rechecks object names and interactions against the frames. The vocabulary includes grasping,
releasing, reaching overhead, using hand support, stepping up or down, crawling,
throwing, catching, and lowering objects. For lifts, pushes or pulls, catches,
and hand support, the model checks the visual evidence a second time. Possible lifts
are flagged for replay.
Timestamps are relative to the start of playback. Use **Show segments without
a clear action** to see quieter segments in the timeline. The confirmed-only export contains only confirmed notes.
Consecutive draft notes with the same movement are grouped when the model sees the same person continuing the same action. When the next segment shows a distinct phase of the same uninterrupted action, its description is appended in order. Cuts and uncertain matches start separate entries. Reviewed or edited notes keep their original ranges.
The app estimates an exposure adjustment for the analysis frames. You replay the original video.
If most samples have too little light, highlight detail, or contrast, the note reads
**Lighting obscures movement**. Visible frozen frames are marked unchanged.

Choose **Male claimant** or **Female claimant** before analysis to use that wording in generated action notes and the confirmed report. **Unspecified** keeps the wording neutral. With clothing cues, the
app can flag a possible match for that claimant. A selected frame can also guide appearance matching. The report label is supplied by the reviewer.

Example of a report entry with clothing cues and **Female claimant** selected.


```text
[00:00:08–00:00:12]
Possible clothing match for the female claimant.
Video was taken of the female claimant as she jogged along a paved path.
```

Similar outfits, obstructions, and camera cuts can make attribution uncertain. The app can
miss brief actions or mistake bending over an object for lifting it. Verify
the notes against the original footage before relying on them for an
insurance review.

## Measure review quality

Open [Review Benchmark](tools/Review-Benchmark.html) as a downloaded HTML file in your browser.
Choose representative recordings, including uneventful ones. Have a reviewer independently
watch each entire original and record its important movements, timestamps, and time spent.
Lock that reference in the benchmark before opening the completed saved review from this
build. Match each reference to an original software note, flag notes containing unsupported
claims, and enter the assisted review time. Export the CSV before closing the benchmark.
The counts compare original model output even when someone has edited or dismissed a note.

General analysis takes an additional source-resolution look at moving areas. Person-focused
analysis keeps the full view to avoid switching to a bystander. Proposed lifts require a
before-and-after frame pair. A candidate lift goes to manual review. Replay the
timestamps and enter your own observation before confirming it.
Detailed mode rechecks otherwise quiet, unchanged, or inactive-match windows for image
changes at up to 24 samples per second. A visible change gets a replay timestamp;
lighting changes and camera motion can also trigger this flag. This adds decoding time.

## Reconnect to the launcher

If the review tab loses its connection, start the EXE again or select **Open
review window** in the running launcher. Select your video again in the new
tab. Save the review in the old tab and open that file in the new tab.
On Windows, select **Exit** in the launcher when you're finished. On Mac, click **Quit** in the launcher.

## Build from source

On Windows x64, extract the official Windows x64 ZIP for Node.js. Pass the
folder containing `node.exe` and its `LICENSE` to the build script.

```powershell
.\build-windows.ps1 -NodeDirectory C:\path\to\node
```

The script packages the launcher, local review interface, and Node runtime
into one Windows executable.
