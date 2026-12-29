import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Backdrop, Button, Card, Chip, Field, GradientFill, type IconName } from '@/components/ui';
import { Fonts, OnGradient, Spacing, type GradientName } from '@/constants/theme';
import {
  EFFORT_LEVELS,
  estimateCalories,
  formatDuration,
  getWorkoutType,
  type WorkoutType,
} from '@/data/workouts';
import { getGoals } from '@/db/queries';
import { useFocusedQuery } from '@/hooks/use-focused-query';
import { useStopwatch } from '@/hooks/use-stopwatch';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { toDayKey } from '@/lib/dates';
import {
  cancelMilestones,
  endLiveWorkout,
  scheduleMilestones,
  showLiveWorkout,
} from '@/lib/live-notification';
import {
  clearLiveWorkout,
  completeLiveWorkout,
  getLiveWorkout,
  saveLiveWorkout,
  type LiveWorkoutState,
} from '@/lib/live-workout';
import { goBack } from '@/lib/navigation';

export { ErrorBoundary } from '@/components/load-error';

// Browsers' wake lock needs a user gesture and errors otherwise; phones keep the screen on.
const useKeepScreenOn = Platform.OS === 'web' ? () => {} : useKeepAwake;

function confirmDiscard() {
  return confirm({
    title: 'Discard this workout?',
    message: 'The time you’ve recorded will be lost.',
    action: 'Discard',
    cancel: 'Keep it',
    destructive: true,
  });
}

export default function WorkoutScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const { data: saved, db } = useFocusedQuery(getLiveWorkout);
  const [choice, setChoice] = useState<'continue' | 'new' | null>(null);
  const requested = getWorkoutType(type);

  if (saved === undefined) return <Backdrop />;
  if (saved && saved.type !== requested.id && choice === null) {
    return (
      <Unfinished
        saved={getWorkoutType(saved.type)}
        requested={requested}
        onContinue={() => setChoice('continue')}
        onStartNew={async () => {
          if (!(await confirmDiscard())) return;
          await clearLiveWorkout(db);
          setChoice('new');
        }}
      />
    );
  }
  if (saved && choice !== 'new') {
    return <LiveWorkout type={getWorkoutType(saved.type)} saved={saved} />;
  }
  return <LiveWorkout type={requested} saved={null} />;
}

/** Asks what to do about a workout that was never saved before starting a different one. */
function Unfinished({
  saved,
  requested,
  onContinue,
  onStartNew,
}: {
  saved: WorkoutType;
  requested: WorkoutType;
  onContinue: () => void;
  onStartNew: () => void;
}) {
  const theme = useTheme();
  const accent = theme[saved.color === 'tint' ? 'tintText' : saved.color];
  return (
    <View style={styles.fill}>
      <Backdrop />
      <SafeAreaView style={[styles.safe, styles.choice]}>
        <Card accent={saved.color}>
          <View style={styles.header}>
            <Icon name={saved.icon} size={28} color={accent} />
            <ThemedText type="heading" style={styles.fill}>
              You have an unsaved workout
            </ThemedText>
          </View>
          <ThemedText themeColor="textSecondary">
            Your {saved.name} hasn&apos;t been saved yet. Go back to it, or discard it and start{' '}
            {requested.name}.
          </ThemedText>
        </Card>
        <Button label={`Continue ${saved.name}`} color={saved.color} onPress={onContinue} />
        <Button
          label={`Discard it and start ${requested.name}`}
          variant="secondary"
          onPress={onStartNew}
        />
        <Button label="Not now" variant="secondary" onPress={goBack} />
      </SafeAreaView>
    </View>
  );
}

function LiveWorkout({ type, saved }: { type: WorkoutType; saved: LiveWorkoutState | null }) {
  useKeepScreenOn();
  const db = useSQLiteContext();
  const theme = useTheme();
  const accent = theme[type.color === 'tint' ? 'tintText' : type.color];

  const [startedAt] = useState(() => (saved ? new Date(saved.startedAt) : new Date()));
  const { state: clock, seconds, running, pause, resume } = useStopwatch(saved ?? undefined);
  const [ended, setEnded] = useState(saved?.ended ?? false);
  const [closing, setClosing] = useState(false);
  const [weightKg, setWeightKg] = useState(70);

  // Save every change, so the workout can be picked up again if the app is closed.
  const { accumulatedMs, runningSince } = clock;
  useEffect(() => {
    saveLiveWorkout(db, {
      type: type.id,
      startedAt: startedAt.toISOString(),
      accumulatedMs,
      runningSince,
      ended,
    }).catch(() => {});
  }, [db, type, startedAt, accumulatedMs, runningSince, ended]);

  // Android's back button and gesture.
  const allowLeaving = usePreventRemove(!closing, async ({ repeat }) => {
    if (!(await confirmDiscard())) return;
    await clearLiveWorkout(db);
    setClosing(true);
    repeat();
  });

  function leave() {
    setClosing(true);
    allowLeaving();
    goBack();
  }

  useEffect(() => {
    getGoals(db).then((g) => setWeightKg(g.weightKg));
  }, [db]);

  const calories = estimateCalories(type, seconds, weightKg);

  // Live notification: refreshed every 15 s and whenever the app goes to the background, with
  // milestone cheers scheduled ahead so they arrive even while the app is suspended.
  const latest = useRef({ seconds, calories, running });
  useEffect(() => {
    latest.current = { seconds, calories, running };
  });
  useEffect(() => {
    if (ended) return;
    const push = () =>
      showLiveWorkout(
        type,
        latest.current.seconds,
        latest.current.calories,
        !latest.current.running,
      );
    push();
    if (running) scheduleMilestones(type, latest.current.seconds);
    else cancelMilestones();
    const timer = running ? setInterval(push, 15_000) : undefined;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') push();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [type, running, ended]);
  useEffect(() => () => void endLiveWorkout(), []);

  function finish() {
    pause();
    setEnded(true);
    endLiveWorkout();
  }

  if (ended) {
    return (
      <Summary
        type={type}
        seconds={seconds}
        weightKg={weightKg}
        startedAt={startedAt}
        onResume={() => {
          setEnded(false);
          resume();
        }}
        onDiscard={async () => {
          if (!(await confirmDiscard())) return;
          await clearLiveWorkout(db);
          leave();
        }}
        onSaved={leave}
      />
    );
  }

  return (
    <View style={styles.fill}>
      <Backdrop />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Icon name={type.icon} size={30} color={accent} />
          <ThemedText type="heading">{type.name}</ThemedText>
        </View>

        <View style={styles.metrics}>
          <ThemedText style={[styles.time, { color: theme.skyText }]}>
            {formatDuration(seconds)}
          </ThemedText>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.caption}>
            {running ? 'ELAPSED' : 'PAUSED'}
          </ThemedText>

          <View style={styles.metricRow}>
            <Metric value={String(calories)} unit="KCAL" label="Active calories" color="move" />
            <Metric
              value={String(Math.floor(seconds / 60))}
              unit="MIN"
              label="Exercise"
              color="tint"
            />
          </View>
        </View>

        <View style={styles.controls}>
          <RoundControl
            label={running ? 'Pause' : 'Resume'}
            icon={
              running
                ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
            }
            color="warm"
            onPress={running ? pause : resume}
          />
          <RoundControl
            label="Finish"
            icon={{ mci: 'flag-checkered' }}
            color="tint"
            onPress={finish}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

function Metric({
  value,
  unit,
  label,
  color,
}: {
  value: string;
  unit: string;
  label: string;
  color: GradientName;
}) {
  const theme = useTheme();
  const c = theme[color === 'tint' ? 'tintText' : color];
  return (
    <View style={styles.metric}>
      <ThemedText style={[styles.metricValue, { color: c }]}>
        {value}
        <ThemedText style={[styles.metricUnit, { color: c }]}> {unit}</ThemedText>
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

function RoundControl({
  label,
  icon,
  color,
  onPress,
}: {
  label: string;
  icon: IconName;
  color: GradientName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.control, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      <GradientFill name={color} raised style={styles.controlCircle}>
        <Icon name={icon} size={36} color={OnGradient[color]} />
      </GradientFill>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

function Summary({
  type,
  seconds,
  weightKg,
  startedAt,
  onResume,
  onDiscard,
  onSaved,
}: {
  type: WorkoutType;
  seconds: number;
  weightKg: number;
  startedAt: Date;
  onResume: () => void;
  onDiscard: () => void;
  onSaved: () => void;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [effort, setEffort] = useState(3);
  const [distance, setDistance] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Forgot to stop the timer? The duration can be corrected before saving.
  const [initialMinutes] = useState(() => String(Math.max(1, Math.round(seconds / 60))));
  const [minutes, setMinutes] = useState(initialMinutes);
  const editedMinutes = Number(minutes);
  const edited = minutes !== initialMinutes;
  const durationValid =
    !edited || (Number.isFinite(editedMinutes) && editedMinutes > 0 && editedMinutes <= 1440);
  // Keep the exact timed duration unless the person changes the minutes.
  const finalSeconds = edited && durationValid ? Math.round(editedMinutes * 60) : seconds;
  const calories = estimateCalories(type, finalSeconds, weightKg, effort);
  const km = Number(distance.replace(',', '.'));

  async function save() {
    setSaving(true);
    await completeLiveWorkout(db, {
      day: toDayKey(startedAt),
      type: type.id,
      started_at: startedAt.toISOString(),
      duration_sec: finalSeconds,
      calories,
      distance_km: type.distance && km > 0 ? km : null,
      effort,
      note: note.trim(),
    }).then(onSaved, () => {
      setSaving(false);
      setSaveFailed(true);
    });
  }

  return (
    <View style={styles.fill}>
      <Backdrop />
      <ScrollView contentContainerStyle={styles.summary} keyboardShouldPersistTaps="handled">
        <SafeAreaView style={styles.summaryInner}>
          <ThemedText type="subtitle">Nice work!</ThemedText>
          <Card accent={type.color}>
            <View style={styles.header}>
              <Icon
                name={type.icon}
                size={28}
                color={theme[type.color === 'tint' ? 'tintText' : type.color]}
              />
              <ThemedText type="heading">{type.name}</ThemedText>
            </View>
            <View style={styles.metricRow}>
              <Metric value={formatDuration(finalSeconds)} unit="" label="Duration" color="sky" />
              <Metric value={String(calories)} unit="KCAL" label="Active calories" color="move" />
            </View>
          </Card>

          <Card>
            <Field
              label="Duration (minutes) — adjust if you forgot to stop the timer"
              value={minutes}
              onChangeText={setMinutes}
              keyboardType="number-pad"
            />
            <ThemedText type="smallBold">How hard was it?</ThemedText>
            <View style={styles.chips}>
              {EFFORT_LEVELS.map((e) => (
                <Chip
                  key={e.value}
                  label={e.label}
                  selected={effort === e.value}
                  onPress={() => setEffort(e.value)}
                />
              ))}
            </View>
            {type.distance && (
              <Field
                label="Distance (km, optional)"
                value={distance}
                onChangeText={setDistance}
                keyboardType="decimal-pad"
                placeholder="e.g. 5.2"
              />
            )}
            <Field
              label="Notes (optional)"
              value={note}
              onChangeText={setNote}
              placeholder="How did it feel?"
              multiline
            />
          </Card>

          <Button
            label="Save workout"
            icon={{ ios: 'checkmark', android: 'check', web: 'check' }}
            color={type.color}
            disabled={saving || !durationValid || finalSeconds < 1}
            onPress={save}
          />
          {saveFailed && (
            <ThemedText type="small">Couldn’t save the workout. Please try again.</ThemedText>
          )}
          <Button label="Resume" variant="secondary" onPress={onResume} />
          <Button label="Discard" variant="secondary" onPress={onDiscard} />
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  safe: {
    flex: 1,
    padding: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  choice: {
    justifyContent: 'center',
    gap: Spacing.three,
  },
  metrics: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.one,
  },
  time: {
    fontFamily: Fonts.rounded,
    fontSize: 84,
    lineHeight: 96,
    fontWeight: 700,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    letterSpacing: 1.4,
    fontSize: 12,
  },
  metricRow: {
    flexDirection: 'row',
    gap: Spacing.four,
    marginTop: Spacing.four,
  },
  metric: {
    flex: 1,
    gap: Spacing.half,
  },
  metricValue: {
    fontFamily: Fonts.rounded,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    fontFamily: Fonts.rounded,
    fontSize: 18,
    fontWeight: 700,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingBottom: Spacing.three,
  },
  control: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  controlCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    flexGrow: 1,
  },
  summaryInner: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
