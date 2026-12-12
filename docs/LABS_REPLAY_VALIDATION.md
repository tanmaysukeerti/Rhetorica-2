# Labs speech replay

Test Login opens a browser-local guest session. It does not create a Firebase account, grant cloud entitlements, or share guest practice between devices. During a guest session go to Labs, pick a starting point, and record a take. Labs decodes the audio locally, highlights active stretches, and offers jump buttons for internal quiet gaps of at least 700 ms. Leading and trailing silence are not counted. Playback is temporary; the raw take is not uploaded or saved in the guest flow.

The default detector (rms-2) measures waveform activity, not speech. To compare the experimental speech detector on the same prompt, open the homepage with `?speech=experimental` before entering Test Login. Silero v5 runs on-device and may count other voices. The model and runtime are fetched from the app's own origin only when used; no audio is sent to the asset host. If the model fails to start, Labs retains the explicitly labeled waveform result.

The guest flow does not generate transcripts or a delivery score. Any separately approved cloud word timings are provisional; pace and filler cues depend on timing quality, token coverage, and sufficient audio. Possible pauses and repetitions are listening cues, not mistakes. No accent, nervousness, stammering, or maximum potential is inferred.

## Validation

- Automated fixtures cover a clear internal gap, excluded lead-in/out, short audio, silence, clipping, continuous noise, and rejected low-quality or unordered timed words.
- Before making the model the default, compare waveform, experimental Silero, and WebRTC VAD against human-marked speech intervals. Include quiet and noisy rooms, background voices, headsets and phone mics, varied English speech, and cases where silence is intentional. Check speech interval overlap, missed and false gaps, timing drift, decode failures, and time to replay on modest devices. WebRTC VAD and the human-marked benchmark are not part of this release.
- Before enabling new transcription or scoring, review retention and age safeguards, test recognition on consented recordings, and calibrate each scored claim against independent reviewers. Do not use the VAD as a score.
