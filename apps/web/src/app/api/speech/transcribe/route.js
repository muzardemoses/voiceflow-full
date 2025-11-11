import { auth } from "@/auth";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const audioFile = formData.get("audio");

    if (!audioFile) {
      return Response.json(
        { error: "No audio file provided" },
        { status: 400 },
      );
    }

    // Handle different types of audio input
    let audioBuffer;

    try {
      if (audioFile instanceof File || audioFile instanceof Blob) {
        // Web/standard File object
        console.log("Processing File/Blob object");
        const arrayBuffer = await audioFile.arrayBuffer();
        audioBuffer = Buffer.from(arrayBuffer);
      } else if (typeof audioFile === "object" && audioFile.uri) {
        // React Native file object with URI - fetch from URI
        console.log(
          "Processing React Native file object with URI:",
          audioFile.uri,
        );
        const response = await fetch(audioFile.uri);
        if (!response.ok) {
          throw new Error(`Failed to fetch audio from URI: ${response.status}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        audioBuffer = Buffer.from(arrayBuffer);
      } else if (typeof audioFile === "string") {
        // Base64 encoded audio data
        console.log("Processing base64 audio data");
        audioBuffer = Buffer.from(audioFile, "base64");
      } else {
        console.error(
          "Unknown audio file format:",
          typeof audioFile,
          audioFile,
        );
        throw new Error("Unsupported audio file format");
      }
    } catch (fetchError) {
      console.error("Error processing audio file:", fetchError);
      return Response.json(
        { error: "Failed to process audio file" },
        { status: 400 },
      );
    }

    const audioBase64 = audioBuffer.toString("base64");

    // Call Google Cloud Speech-to-Text API
    const speechResponse = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          config: {
            encoding: "MP3", // Changed from WEBM_OPUS to MP3 for better mobile compatibility
            sampleRateHertz: 44100, // Standard sample rate for mobile recordings
            languageCode: "en-US",
            enableAutomaticPunctuation: true,
            model: "latest_short", // Use latest_short for better real-time performance
            audioChannelCount: 1,
            useEnhanced: true,
          },
          audio: {
            content: audioBase64,
          },
        }),
      },
    );

    if (!speechResponse.ok) {
      const errorText = await speechResponse.text();
      console.error("Google Speech API error:", errorText);
      return Response.json(
        { error: "Speech recognition failed" },
        { status: 500 },
      );
    }

    const speechData = await speechResponse.json();

    // Extract transcription
    let transcription = "";
    let confidence = 0;

    if (speechData.results && speechData.results.length > 0) {
      const result = speechData.results[0];
      if (result.alternatives && result.alternatives.length > 0) {
        transcription = result.alternatives[0].transcript;
        confidence = Math.round((result.alternatives[0].confidence || 0) * 100);
      }
    }

    if (!transcription) {
      return Response.json(
        { error: "No speech detected in audio" },
        { status: 400 },
      );
    }

    return Response.json({
      transcription,
      confidence,
    });
  } catch (error) {
    console.error("Transcription error:", error);
    return Response.json({ error: "Failed to process audio" }, { status: 500 });
  }
}
