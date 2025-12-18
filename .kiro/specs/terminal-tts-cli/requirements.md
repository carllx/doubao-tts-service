# Requirements Document

## Introduction

本功能实现从 macOS/Linux/Windows Terminal 直接调用豆包 TTS API 的能力。通过 Puppeteer 管理浏览器实例，在浏览器上下文中执行 WebSocket 调用，绕过 HttpOnly Cookie 认证限制。

## Glossary

- **TTS**: Text-to-Speech，文本转语音
- **Puppeteer**: Node.js 浏览器自动化库
- **SRT**: SubRip 字幕格式
- **AAC**: Advanced Audio Coding，音频格式

## Requirements

### Requirement 1: HTTP 服务 ✅

**User Story:** As a developer, I want to call TTS via HTTP API, so that I can integrate it with any programming language.

#### Acceptance Criteria

1. ✅ WHEN the server starts THEN the system SHALL launch a browser and navigate to doubao.com
2. ✅ WHEN POST /tts is called THEN the system SHALL return audio data in AAC format
3. ✅ WHEN speaker parameter is provided THEN the system SHALL use the specified voice
4. ✅ WHEN srt=true THEN the system SHALL return JSON with audio and subtitle

### Requirement 2: CLI 客户端 ✅

**User Story:** As a developer, I want to use command line to generate speech, so that I can quickly test and automate.

#### Acceptance Criteria

1. ✅ WHEN text is provided THEN the system SHALL generate audio file
2. ✅ WHEN -s flag is used THEN the system SHALL use the specified speaker
3. ✅ WHEN --list flag is used THEN the system SHALL display all available speakers
4. ✅ WHEN --srt flag is used THEN the system SHALL generate both audio and subtitle files
5. ✅ WHEN text is piped via stdin THEN the system SHALL read and process it

### Requirement 3: 音色选择 ✅

**User Story:** As a developer, I want to select different voice speakers, so that I can generate speech with various voice styles.

#### Acceptance Criteria

1. ✅ WHEN a speaker name is provided THEN the system SHALL map it to the correct speaker ID
2. ✅ WHEN an invalid speaker name is provided THEN the system SHALL fall back to the default speaker
3. ✅ WHEN --list flag is used THEN the system SHALL display all 44 speakers grouped by category

### Requirement 4: Cookie 管理 ✅

**User Story:** As a developer, I want the system to manage authentication automatically, so that I don't need to login every time.

#### Acceptance Criteria

1. ✅ WHEN browser starts THEN the system SHALL restore cookies from ~/.doubao-cookies.json
2. ✅ WHEN user logs in THEN the system SHALL save cookies for future use
3. ✅ WHEN cookies are valid THEN the system SHALL skip login prompt

### Requirement 5: SRT 字幕 ✅

**User Story:** As a developer, I want to generate subtitles along with audio, so that I can create video content.

#### Acceptance Criteria

1. ✅ WHEN srt option is enabled THEN the system SHALL split text into sentences
2. ✅ WHEN audio is generated THEN the system SHALL calculate timestamps based on audio duration
3. ✅ WHEN output is saved THEN the system SHALL create both .aac and .srt files

## Implementation Status

| Requirement | Status | Implementation |
|-------------|--------|----------------|
| HTTP 服务 | ✅ 完成 | `cli/tts-server.js` |
| CLI 客户端 | ✅ 完成 | `cli/tts-client.js` |
| 音色选择 | ✅ 完成 | `lib/speakers.js` |
| Cookie 管理 | ✅ 完成 | `lib/browser-manager.js` |
| SRT 字幕 | ✅ 完成 | `lib/tts-core.js` |
