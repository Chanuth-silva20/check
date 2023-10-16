import {
  StyleSheet,
  Text,
  StatusBar,
  View,
  Image,
  ScrollView,
  TouchableOpacity,
  Button,
  RefreshControl,
} from "react-native";
import React, { useState, useEffect } from "react";
import { colors, network } from "../../constants";
import { Ionicons } from "@expo/vector-icons";
import loadingIcon from "../../assets/image/voice/loading.gif";
import recordIcon from "../../assets/image/voice/recordingIcon.png";
import voiceLoadingIcon from "../../assets/image/voice/voiceLoading.gif";
import applogo from "../../assets/logo/logo.png";
import { Audio } from "expo-av";

const VoiceEmotionScreen = ({ navigation, route }) => {
  const { user } = route.params;
  const [error, setError] = useState("");
  const [UserInfo, setUserInfo] = useState({});

  const [recording, setRecording] = useState();
  const [recordedSound, setRecordedSound] = useState("");
  const [predictEmotion, setPredictEmotion] = useState("");
  const [emoji, setEmoji] = useState("");

  const [loadingI, setLoadingI] = useState(false);
  const [recordingI, setRecordingI] = useState(false);

  async function startRecording() {
    setRecordingI(true);
    setPredictEmotion("");
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (perm.status === "granted") {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const recordingOptions = {
          android: {
            extension: ".wav",
            outputFormat: Audio.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_WAV,
            audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_PCM,
            audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: ".caf",
            audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
        };

        const { recording } = await Audio.Recording.createAsync(
          recordingOptions
        );
        setRecording(recording);
      }
    } catch (err) {}
  }

  async function stopRecording() {
    setRecording(undefined);
    setRecordingI(false);
    await recording.stopAndUnloadAsync();
    const { sound, status } = await recording.createNewLoadedSoundAsync();
    setRecordedSound({
      sound: sound,
      duration: getDurationFormatted(status.durationMillis),
      file: recording.getURI(),
    });
    setLoadingI(true);
    const emotion = await uploadAudioAsync(recording.getURI())
      .then((response) => response.json())
      .catch((error) => console.log("error", error));

    const emo = emotion.emotion;

    if (emo) {
      let emojiIcon = ""
      switch (emo) {
        case "neutral":
          emojiIcon = "😐"
          break;
        case "happy":
          emojiIcon = "😀"
          break;
        case "sad":
          emojiIcon = "😥"
          break;
        case "angry":
          emojiIcon = "😡"
          break;
        case "disgust":
          emojiIcon = "😞"
          break;
        case "fear":
          emojiIcon = "😱"
        default:
          break;
      }
      setEmoji(emojiIcon)
      setPredictEmotion(emo);
      setLoadingI(false);
    }
  }

  async function uploadAudioAsync(uri) {
    let apiUrl =
      "https://canme.onrender.com/api/v1/voiceEmo/predict_emotion";
    let uriParts = uri.split(".");
    let fileType = uriParts[uriParts.length - 1];

    let formData = new FormData();
    formData.append("audio", {
      uri,
      name: `recording.${fileType}`,
      type: `audio/x-${fileType}`,
    });

    let options = {
      method: "POST",
      body: formData,
      headers: {
        Accept: "application/json",
        "Content-Type": "multipart/form-data",
      },
    };

    return fetch(apiUrl, options);
  }

  function getDurationFormatted(milliseconds) {
    const minutes = milliseconds / 1000 / 60;
    const seconds = Math.round((minutes - Math.floor(minutes)) * 60);
    return seconds < 10
      ? `${Math.floor(minutes)}:0${seconds}`
      : `${Math.floor(minutes)}:${seconds}`;
  }

  function playRecordedSound() {
    if (recordedSound) {
      recordedSound.sound.replayAsync();
    }
  }

  const convertToJSON = (obj) => {
    try {
      setUserInfo(obj);
    } catch (e) {
      setUserInfo(obj);
    }
  };

  const clear = () => {
    setLoadingI(false);
    setRecordedSound("");
    setEmoji("");
    setPredictEmotion("");
  };

  useEffect(() => {
    convertToJSON(user);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar></StatusBar>
      <View style={styles.topBarContainer}>
        <TouchableOpacity disabled>
          <Ionicons name="menu" size={30} color={colors.muted} />
        </TouchableOpacity>
        <View style={styles.topbarlogoContainer}>
          <Image source={applogo} style={styles.logo} />
          <Text style={styles.toBarText}>MindFulness</Text>
        </View>
        <TouchableOpacity
          style={styles.cartIconContainer}
          onPress={() => navigation.navigate("UserProfile", { user: user })}
        >
          <Ionicons name="person-circle-sharp" size={30} color={colors.muted} />
        </TouchableOpacity>
      </View>
      <View style={styles.bodyContainer}>
        <View style={styles.row1}>
          <Text style={styles.screenNameText}>Voice Emotion</Text>
          <Text style={styles.screenNameTextSentence}>
            click recorded  button start your 😳 detection
          </Text>
        </View>
        <View style={styles.row2}>
          <Text style={{fontSize: 50}} >{emoji}</Text>
          <Text style={styles.emotionPredictText}>{predictEmotion}</Text>
        </View>
        <View style={styles.row3}>
          {recordedSound && (
            <View>
              <Text>
                Recorded Sound duration| {recordedSound.duration}
              </Text>
              <TouchableOpacity
                style={styles.recordBtn}
                onPress={playRecordedSound}
              >
                <Ionicons name="volume-high" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
          )}
        </View>
        <View style={styles.row4}>
          <View style={{marginStart: 50, marginEnd: 40}}>
            {loadingI ? (
              <Image source={loadingIcon} style={{ width: 100, height: 100 }} />
            ) : recordingI ? (
              <TouchableOpacity onPress={stopRecording}>
                <Image
                  source={voiceLoadingIcon}
                  style={{ width: 100, height: 100 }}
                />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={startRecording}>
                <Image
                  source={recordIcon}
                  style={{ width: 100, height: 100 }}
                />
              </TouchableOpacity>
            )}
          </View>
          <View>
            <TouchableOpacity onPress={clear}>
              <Ionicons
                name="ios-close-sharp"
                size={30}
                color={colors.danger}
              />
              <Text>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

export default VoiceEmotionScreen;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirecion: "row",
    backgroundColor: colors.light,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingBottom: 0,
    flex: 1,
  },
  topBarContainer: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  toBarText: {
    fontSize: 15,
    fontWeight: "600",
  },
  topbarlogoContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: 20,
  },
  bodyContainer: {
    width: "100%",
    height: "80%",
    flexDirecion: "row",
    alignItems: "center",
  },
  logo: {
    height: 30,
    width: 30,
    resizeMode: "contain",
  },
  cartIconContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  row1: {
    height: "10%",
  },
  screenNameText: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.muted,
  },
  screenNameTextSentence: {
    fontSize: 15,
    paddingTop: 10,
    fontWeight: "800",
    color: colors.muted,
  },
  row2: {
    height: "40%",
    marginTop: 25,
  },
  emotionPredictText: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.muted,
  },
  row3: {
    height: "35%",
    flexDirecion: "row",
    width: "60%",
  },
  recordBtn: {
    padding: 10,
    width: "100%",
    height: "40%",
    marginBottom: 10,
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  row4:{
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center'
  }
});
