#pragma once

// This header is the single board boundary. GPIO values come from Kconfig and
// default to -1, so a reference build cannot silently drive an unknown pin.
#include "sdkconfig.h"

#define LUMIFY_GPIO_UNUSED (-1)

namespace lumify::board {

constexpr int kMicBclkGpio = CONFIG_LUMIFY_MIC_BCLK_GPIO;
constexpr int kMicWsGpio = CONFIG_LUMIFY_MIC_WS_GPIO;
constexpr int kMicDataGpio = CONFIG_LUMIFY_MIC_DATA_GPIO;
constexpr int kSpeakerBclkGpio = CONFIG_LUMIFY_SPK_BCLK_GPIO;
constexpr int kSpeakerWsGpio = CONFIG_LUMIFY_SPK_WS_GPIO;
constexpr int kSpeakerDataGpio = CONFIG_LUMIFY_SPK_DATA_GPIO;
constexpr int kMicMuteGpio = CONFIG_LUMIFY_MIC_MUTE_GPIO;
constexpr int kStopGpio = CONFIG_LUMIFY_STOP_GPIO;
constexpr int kStartGpio = CONFIG_LUMIFY_START_GPIO;
constexpr int kEndTurnGpio = CONFIG_LUMIFY_END_TURN_GPIO;
constexpr int kStatusLedGpio = CONFIG_LUMIFY_STATUS_LED_GPIO;
constexpr int kProvisionButtonGpio = CONFIG_LUMIFY_PROVISION_BUTTON_GPIO;

constexpr int kMicActiveLevel = CONFIG_LUMIFY_MIC_ACTIVE_LEVEL;
constexpr int kStopActiveLevel = CONFIG_LUMIFY_STOP_ACTIVE_LEVEL;
constexpr int kStartActiveLevel = CONFIG_LUMIFY_START_ACTIVE_LEVEL;
constexpr int kEndTurnActiveLevel = CONFIG_LUMIFY_END_TURN_ACTIVE_LEVEL;
constexpr int kProvisionActiveLevel = CONFIG_LUMIFY_PROVISION_ACTIVE_LEVEL;
constexpr int kMicSampleShift = CONFIG_LUMIFY_MIC_SAMPLE_SHIFT;
constexpr int kMicSampleBits = CONFIG_LUMIFY_MIC_SAMPLE_BITS;

constexpr bool audio_pins_configured() {
    return kMicBclkGpio >= 0 && kMicWsGpio >= 0 && kMicDataGpio >= 0 &&
           kSpeakerBclkGpio >= 0 && kSpeakerWsGpio >= 0 && kSpeakerDataGpio >= 0;
}

}  // namespace lumify::board
