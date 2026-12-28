# ProcessSpace videos

Short films about [ProcessSpace](https://process-space.si), written as code and rendered to MP4 with [HyperFrames](https://github.com/heygen-com/hyperframes).

| Path | What |
|---|---|
| `films/` | One file per film: its texts (Slovenian, English), scenes and timing |
| `assets/shots/` | Pictures of the app with its demo company Velinor, which is made up |
| `voice/` | What is said in a film, and how long each line takes: the voice is the film's clock |
| `build.mjs` | Builds every film: its languages, wide (1920 x 1080) or tall (1080 x 1920) |
| `.github/workflows/render.yml` | Renders them all; the MP4s are the run's artifacts |

```bash
npm ci
npm run check                                          # build and check all films
npx hyperframes preview build/time-off-sl-wide         # watch one in the browser
npx hyperframes render build/time-off-sl-wide -o a.mp4 # render one here (needs FFmpeg)
```

**A new film:** copy `films/time-off.mjs`, change it, add it to `FILMS` in `build.mjs` and push. The workflow finds it by itself.

The code may be reused freely. The ProcessSpace name, logo and pictures of the app belong to ProcessSpace and may not. The Poppins font is under the SIL Open Font License. The draft voice in `voice/` is made with [Piper](https://github.com/OHF-Voice/piper1-gpl) and its Slovenian voice "artur" (data: [artur_studio_tts](https://huggingface.co/datasets/ppisljar/artur_studio_tts), CC BY 4.0). Sound effects come with HyperFrames (Pixabay Content License). Licensed music and voices never go into this repo.
