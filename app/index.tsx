import axios from "axios";
import { Camera } from "expo-camera";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

const GEMINI_API_KEY = "YOUR_API_KEY_HERE";

async function generatePanelFromPrompt(prompt: string, selfieUri: string) {
  if (GEMINI_API_KEY === "YOUR_API_KEY_HERE") {
    Alert.alert("API Key Needed", "Please replace 'YOUR_API_KEY_HERE' with your actual Gemini API key.");
    return null;
  }

  try {
    const selfieBase64 = await FileSystem.readAsStringAsync(selfieUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const payload = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: selfieBase64,
              },
            },
          ],
        },
      ],
    };

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      payload,
      { headers: { "Content-Type": "application/json" } }
    );

    const imageBase64 =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.inline_data?.data;

    if (!imageBase64) {
      console.error("No image data found in Gemini response.");
      return null;
    }

    return `data:image/png;base64,${imageBase64}`;
  } catch (err) {
    console.error("Gemini API error:", err.response?.data?.error || err.message);
    Alert.alert("API Error", `Failed to generate panel: ${err.response?.data?.error?.message || err.message}`);
    return null;
  }
}

export default function App() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [cameraRef, setCameraRef] = useState<Camera | null>(null);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [panels, setPanels] = useState<string[]>([]);
  const [prompt, setPrompt] = useState<string>(
    "A fun comic panel of me as a superhero"
  );
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  if (hasPermission === null) {
    return <View style={styles.center}><Text>Requesting Camera Permission...</Text></View>;
  }
  if (hasPermission === false) {
    return <View style={styles.center}><Text>No access to camera!</Text></View>;
  }

  const takeSelfie = async () => {
    if (cameraRef) {
      const photo = await cameraRef.takePictureAsync({ base64: false });
      setSelfieUri(photo.uri);
    }
  };

  const generatePanel = async () => {
    if (!selfieUri) return Alert.alert("Error", "Take a selfie first!");
    setLoading(true);
    const panelUri = await generatePanelFromPrompt(prompt, selfieUri);
    setLoading(false);
    if (panelUri) setPanels([panelUri, ...panels]);
  };

  const editPanel = async (panelToReplace: string) => {
    if (!selfieUri) {
      return Alert.alert("Error", "Original selfie not available to edit from.");
    }
    setLoading(true);
    const editedUri = await generatePanelFromPrompt(prompt, selfieUri);
    setLoading(false);
    if (editedUri) {
      setPanels((currentPanels) =>
        currentPanels.map((p) => (p === panelToReplace ? editedUri : p))
      );
    } else {
      Alert.alert("Error", "Failed to edit panel.");
    }
  };

  const sharePanel = async (uri: string) => {
    try {
      if (!(await Sharing.isAvailableAsync())) {
        return Alert.alert("Error", "Sharing is not available on this device!");
      }
      const filePath = FileSystem.cacheDirectory + 'comic-panel.png';
      const base64Data = uri.split(';base64,').pop();
      await FileSystem.writeAsStringAsync(filePath, base64Data, { encoding: FileSystem.EncodingType.Base64 });
      await Sharing.shareAsync(filePath);
    } catch (error) {
        console.error("Sharing error:", error);
        Alert.alert("Error", "Could not share the panel.");
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff", paddingTop: 50 }}>
      <View style={styles.container}>
        {!selfieUri ? (
          <Camera
            style={styles.camera}
            type={CameraType.front}
            ref={(ref) => setCameraRef(ref)}
          />
        ) : (
          <Image source={{ uri: selfieUri }} style={styles.camera} />
        )}

        <View style={styles.buttons}>
          <Button
            title={selfieUri ? "Retake Selfie" : "Take Selfie"}
            onPress={() => (selfieUri ? setSelfieUri(null) : takeSelfie())}
          />
          <Button title="Generate Panel" onPress={generatePanel} disabled={!selfieUri || loading}/>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Describe your panel..."
          value={prompt}
          onChangeText={setPrompt}
        />

        {loading && <ActivityIndicator size="large" color="#4CAF50" style={{ margin: 20 }} />}

        <FlatList
          data={panels}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <View style={styles.panelContainer}>
              <Image source={{ uri: item }} style={styles.panelImage} />
              <View style={{ flexDirection: "row", marginTop: 10 }}>
                <TouchableOpacity style={styles.actionButton} onPress={() => sharePanel(item)}>
                  <Text style={{ color: "white" }}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: "#2196F3", marginLeft: 10 }]}
                  onPress={() => editPanel(item)}
                >
                  <Text style={{ color: "white" }}>Edit & Regenerate</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "flex-start", paddingBottom: 50 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  camera: { width: 300, height: 300, borderRadius: 10, marginBottom: 10, backgroundColor: '#ccc' },
  buttons: { flexDirection: "row", justifyContent: "space-around", width: "80%", marginBottom: 10 },
  panelContainer: { marginBottom: 20, alignItems: "center" },
  panelImage: { width: 300, height: 300, borderRadius: 10 },
  actionButton: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 5, backgroundColor: "#4CAF50" },
  input: { borderColor: "#ccc", borderWidth: 1, width: "80%", padding: 10, borderRadius: 5, marginBottom: 10, fontSize: 16 },
});