import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { supabase } from "../../lib/supabase";

type Screen =
  | "loading"
  | "intro"
  | "own"
  | "guess"
  | "submitting"
  | "waiting"
  | "results";

interface GameMeta {
  id: string;
  title: string;
  description: string;
  game_type: string;
  category: string;
}

interface GameItem {
  id: string;
  question_text: string;
  options: string[];
  sort_order: number;
}

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [screen, setScreen] = useState<Screen>("loading");
  const [game, setGame] = useState<GameMeta | null>(null);
  const [items, setItems] = useState<GameItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [ownAnswers, setOwnAnswers] = useState<Record<string, number>>({});
  const [partnerGuesses, setPartnerGuesses] = useState<
    Record<string, number>
  >({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Your partner");

  const [myOwnAnswers, setMyOwnAnswers] = useState<Record<string, number>>(
    {}
  );
  const [myGuesses, setMyGuesses] = useState<Record<string, number>>({});
  const [partnerOwnAnswers, setPartnerOwnAnswers] = useState<
    Record<string, number>
  >({});
  const [partnerGuessesOfMe, setPartnerGuessesOfMe] = useState<
    Record<string, number>
  >({});
  const [myScore, setMyScore] = useState(0);
  const [partnerScore, setPartnerScore] = useState(0);

  useEffect(() => {
    loadGame();
  }, [id]);

  async function loadGame() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", user.id)
      .single();

    if (!profile?.relationship_id) return;
    setRelationshipId(profile.relationship_id);

    const { data: partner } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (partner) setPartnerName(partner.display_name);

    const [gameRes, itemsRes] = await Promise.all([
      supabase.from("games").select("*").eq("id", id).single(),
      supabase
        .from("game_items")
        .select("*")
        .eq("game_id", id)
        .order("sort_order"),
    ]);

    if (!gameRes.data || !itemsRes.data) {
      Alert.alert("Error", "Game not found");
      router.back();
      return;
    }

    setGame(gameRes.data);
    setItems(itemsRes.data);

    const { data: responses } = await supabase
      .from("game_responses")
      .select("user_id, own_answers, partner_guesses, score")
      .eq("game_id", id)
      .eq("relationship_id", profile.relationship_id);

    const mine = responses?.find((r) => r.user_id === user.id);
    const theirs = responses?.find((r) => r.user_id !== user.id);

    if (mine && theirs) {
      calculateResults(
        mine.own_answers as Record<string, number>,
        mine.partner_guesses as Record<string, number>,
        theirs.own_answers as Record<string, number>,
        theirs.partner_guesses as Record<string, number>,
        itemsRes.data
      );
      setScreen("results");
    } else if (mine) {
      setScreen("waiting");
    } else {
      setScreen("intro");
    }
  }

  function calculateResults(
    myOwn: Record<string, number>,
    myGuess: Record<string, number>,
    partnerOwn: Record<string, number>,
    partnerGuess: Record<string, number>,
    gameItems: GameItem[]
  ) {
    setMyOwnAnswers(myOwn);
    setMyGuesses(myGuess);
    setPartnerOwnAnswers(partnerOwn);
    setPartnerGuessesOfMe(partnerGuess);

    let myCorrect = 0;
    let partnerCorrect = 0;

    gameItems.forEach((item) => {
      if (myGuess[item.id] === partnerOwn[item.id]) myCorrect++;
      if (partnerGuess[item.id] === myOwn[item.id]) partnerCorrect++;
    });

    setMyScore(myCorrect);
    setPartnerScore(partnerCorrect);
  }

  function handleSelectOption(optionIdx: number) {
    setSelectedOption(optionIdx);
  }

  function handleNextOwn() {
    if (selectedOption === null) return;

    const item = items[currentIndex];
    const newOwn = { ...ownAnswers, [item.id]: selectedOption };
    setOwnAnswers(newOwn);
    setSelectedOption(null);

    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCurrentIndex(0);
      setScreen("guess");
    }
  }

  function handleNextGuess() {
    if (selectedOption === null) return;

    const item = items[currentIndex];
    const newGuesses = { ...partnerGuesses, [item.id]: selectedOption };
    setPartnerGuesses(newGuesses);
    setSelectedOption(null);

    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      submitGame(ownAnswers, newGuesses);
    }
  }

  async function submitGame(
    own: Record<string, number>,
    guesses: Record<string, number>
  ) {
    if (!userId || !relationshipId) return;
    setScreen("submitting");

    const { error } = await supabase.from("game_responses").insert({
      game_id: id,
      relationship_id: relationshipId,
      user_id: userId,
      own_answers: own,
      partner_guesses: guesses,
    });

    if (error) {
      Alert.alert("Error", error.message);
      setScreen("guess");
      return;
    }

    const { data: partnerRes } = await supabase
      .from("game_responses")
      .select("own_answers, partner_guesses")
      .eq("game_id", id)
      .eq("relationship_id", relationshipId)
      .neq("user_id", userId)
      .single();

    if (partnerRes) {
      calculateResults(
        own,
        guesses,
        partnerRes.own_answers as Record<string, number>,
        partnerRes.partner_guesses as Record<string, number>,
        items
      );
      setScreen("results");
    } else {
      setScreen("waiting");
    }
  }

  async function refreshWaiting() {
    if (!userId || !relationshipId) return;

    const { data: responses } = await supabase
      .from("game_responses")
      .select("user_id, own_answers, partner_guesses")
      .eq("game_id", id)
      .eq("relationship_id", relationshipId);

    const mine = responses?.find((r) => r.user_id === userId);
    const theirs = responses?.find((r) => r.user_id !== userId);

    if (mine && theirs) {
      calculateResults(
        mine.own_answers as Record<string, number>,
        mine.partner_guesses as Record<string, number>,
        theirs.own_answers as Record<string, number>,
        theirs.partner_guesses as Record<string, number>,
        items
      );
      setScreen("results");
    }
  }

  if (screen === "loading" || screen === "submitting") {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E8927C" />
      </View>
    );
  }

  if (screen === "intro" && game) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.introContent}>
          <Text style={styles.introEmoji}>
            {game.game_type === "you_or_me" ? "🤔" : game.game_type === "multiple_choice" ? "🎯" : "⚡"}
          </Text>
          <Text style={styles.introTitle}>{game.title}</Text>
          <Text style={styles.introDesc}>{game.description}</Text>
          <View style={styles.introSteps}>
            <View style={styles.introStep}>
              <Text style={styles.introStepNum}>1</Text>
              <Text style={styles.introStepText}>
                Answer {items.length} questions about yourself
              </Text>
            </View>
            <View style={styles.introStep}>
              <Text style={styles.introStepNum}>2</Text>
              <Text style={styles.introStepText}>
                Guess your partner's answers
              </Text>
            </View>
            <View style={styles.introStep}>
              <Text style={styles.introStepNum}>3</Text>
              <Text style={styles.introStepText}>
                See how well you know each other
              </Text>
            </View>
          </View>
        </View>
        <Pressable
          style={styles.button}
          onPress={() => setScreen("own")}
        >
          <Text style={styles.buttonText}>Start Game</Text>
        </Pressable>
      </View>
    );
  }

  if ((screen === "own" || screen === "guess") && items.length > 0) {
    const item = items[currentIndex];
    const isGuessPhase = screen === "guess";
    const totalSteps = items.length * 2;
    const currentStep = isGuessPhase
      ? items.length + currentIndex + 1
      : currentIndex + 1;
    const progress = currentStep / totalSteps;

    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        <View style={styles.phaseTag}>
          <Text style={styles.phaseTagText}>
            {isGuessPhase ? `Guess ${partnerName}'s answer` : "Your answer"}
          </Text>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[styles.progressFill, { width: `${progress * 100}%` }]}
          />
        </View>

        <View style={styles.questionContent}>
          <Text style={styles.stepLabel}>
            {currentIndex + 1} of {items.length}
          </Text>
          <Text style={styles.questionText}>{item.question_text}</Text>

          <View style={styles.optionsContainer}>
            {item.options.map((opt: string, idx: number) => (
              <Pressable
                key={idx}
                style={[
                  styles.optionBtn,
                  selectedOption === idx && styles.optionBtnSelected,
                ]}
                onPress={() => handleSelectOption(idx)}
              >
                <Text
                  style={[
                    styles.optionText,
                    selectedOption === idx && styles.optionTextSelected,
                  ]}
                >
                  {opt}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          style={[
            styles.button,
            selectedOption === null && styles.buttonDisabled,
          ]}
          onPress={isGuessPhase ? handleNextGuess : handleNextOwn}
          disabled={selectedOption === null}
        >
          <Text style={styles.buttonText}>
            {currentIndex < items.length - 1
              ? "Next"
              : isGuessPhase
                ? "Submit"
                : "Now guess!"}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (screen === "waiting") {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.waitingContent}>
          <View style={styles.waitingCircle}>
            <Text style={styles.waitingEmoji}>⏳</Text>
          </View>
          <Text style={styles.waitingTitle}>Game submitted!</Text>
          <Text style={styles.waitingSubtitle}>
            Waiting for {partnerName} to play...
          </Text>
          <Pressable style={styles.refreshButton} onPress={refreshWaiting}>
            <Text style={styles.refreshButtonText}>Check again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (screen === "results" && items.length > 0) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <ScrollView
          style={styles.resultsScroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.resultsTitle}>{game?.title}</Text>

          <View style={styles.scoreCards}>
            <View style={styles.scoreCard}>
              <Text style={styles.scoreNum}>
                {myScore}/{items.length}
              </Text>
              <Text style={styles.scoreLabel}>You guessed</Text>
            </View>
            <View style={styles.scoreCard}>
              <Text style={styles.scoreNum}>
                {partnerScore}/{items.length}
              </Text>
              <Text style={styles.scoreLabel}>{partnerName} guessed</Text>
            </View>
          </View>

          {items.map((item) => {
            const myOwn = myOwnAnswers[item.id];
            const partnerOwn = partnerOwnAnswers[item.id];
            const myGuess = myGuesses[item.id];
            const partnerGuess = partnerGuessesOfMe[item.id];
            const iGuessedRight = myGuess === partnerOwn;
            const theyGuessedRight = partnerGuess === myOwn;

            return (
              <View key={item.id} style={styles.resultItem}>
                <Text style={styles.resultQuestion}>
                  {item.question_text}
                </Text>

                <View style={styles.resultRow}>
                  <Text style={styles.resultRowLabel}>You said:</Text>
                  <Text style={styles.resultRowValue}>
                    {item.options[myOwn]}
                  </Text>
                </View>
                <View style={styles.resultRow}>
                  <Text style={styles.resultRowLabel}>
                    {partnerName} said:
                  </Text>
                  <Text style={styles.resultRowValue}>
                    {item.options[partnerOwn]}
                  </Text>
                </View>

                <View style={styles.resultGuesses}>
                  <View
                    style={[
                      styles.guessBadge,
                      iGuessedRight
                        ? styles.guessCorrect
                        : styles.guessWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.guessText,
                        iGuessedRight
                          ? styles.guessTextCorrect
                          : styles.guessTextWrong,
                      ]}
                    >
                      You {iGuessedRight ? "✓" : "✗"}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.guessBadge,
                      theyGuessedRight
                        ? styles.guessCorrect
                        : styles.guessWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.guessText,
                        theyGuessedRight
                          ? styles.guessTextCorrect
                          : styles.guessTextWrong,
                      ]}
                    >
                      {partnerName} {theyGuessedRight ? "✓" : "✗"}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    paddingHorizontal: 28,
    paddingTop: 56,
    paddingBottom: 36,
  },
  centered: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    position: "absolute",
    top: 56,
    right: 28,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  closeText: {
    fontSize: 18,
    color: "#999",
  },
  phaseTag: {
    alignSelf: "center",
    backgroundColor: "#fff",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  phaseTagText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#E8927C",
  },
  progressBar: {
    height: 4,
    backgroundColor: "#E0D8D5",
    borderRadius: 2,
    marginBottom: 24,
  },
  progressFill: {
    height: 4,
    backgroundColor: "#E8927C",
    borderRadius: 2,
  },
  introContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  introEmoji: {
    fontSize: 56,
    marginBottom: 20,
  },
  introTitle: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 12,
  },
  introDesc: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  introSteps: {
    gap: 16,
    width: "100%",
  },
  introStep: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  introStepNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFF0EC",
    textAlign: "center",
    lineHeight: 32,
    fontSize: 15,
    fontWeight: "600",
    color: "#E8927C",
  },
  introStepText: {
    flex: 1,
    fontSize: 15,
    color: "#444",
  },
  questionContent: {
    flex: 1,
    justifyContent: "center",
  },
  stepLabel: {
    fontSize: 13,
    color: "#B0A8A4",
    textAlign: "center",
    marginBottom: 16,
  },
  questionText: {
    fontSize: 22,
    fontWeight: "300",
    color: "#333",
    textAlign: "center",
    lineHeight: 32,
    marginBottom: 32,
  },
  optionsContainer: {
    gap: 10,
  },
  optionBtn: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  optionBtnSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  optionText: {
    fontSize: 16,
    color: "#444",
  },
  optionTextSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  button: {
    backgroundColor: "#C9ADA1",
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  waitingContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  waitingCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  waitingEmoji: {
    fontSize: 36,
  },
  waitingTitle: {
    fontSize: 24,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 8,
  },
  waitingSubtitle: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
    marginBottom: 24,
  },
  refreshButton: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#E8927C",
  },
  refreshButtonText: {
    color: "#E8927C",
    fontSize: 15,
    fontWeight: "600",
  },
  resultsScroll: {
    flex: 1,
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 28,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 20,
  },
  scoreCards: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  scoreCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  scoreNum: {
    fontSize: 32,
    fontWeight: "300",
    color: "#E8927C",
  },
  scoreLabel: {
    fontSize: 13,
    color: "#B0A8A4",
    marginTop: 4,
  },
  resultItem: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },
  resultQuestion: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  resultRowLabel: {
    fontSize: 14,
    color: "#888",
  },
  resultRowValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  resultGuesses: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  guessBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  guessCorrect: {
    backgroundColor: "#E8F5E9",
  },
  guessWrong: {
    backgroundColor: "#FFF0EC",
  },
  guessText: {
    fontSize: 13,
    fontWeight: "600",
  },
  guessTextCorrect: {
    color: "#4CAF50",
  },
  guessTextWrong: {
    color: "#E8927C",
  },
});
