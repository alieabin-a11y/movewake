import { useEffect, useState } from 'react';
import type { MissionType } from '../../types/alarm';
import type { TargetPoseId } from '../../lib/pose/poseTypes';

export interface MissionDemoGuideProps {
  missionType: MissionType;
  targetPoseId?: TargetPoseId;
  compact?: boolean;
}

function StickFigure({
  head,
  shoulders,
  leftElbow,
  leftWrist,
  rightElbow,
  rightWrist,
  hips,
  leftKnee,
  leftAnkle,
  rightKnee,
  rightAnkle,
  highlight = '#7CC4FA',
}: {
  head: [number, number];
  shoulders: [[number, number], [number, number]];
  leftElbow: [number, number];
  leftWrist: [number, number];
  rightElbow: [number, number];
  rightWrist: [number, number];
  hips: [[number, number], [number, number]];
  leftKnee: [number, number];
  leftAnkle: [number, number];
  rightKnee: [number, number];
  rightAnkle: [number, number];
  highlight?: string;
}) {
  const [ls, rs] = shoulders;
  const [lh, rh] = hips;
  const neck: [number, number] = [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2];
  const pelvis: [number, number] = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2];

  const segments: Array<[[number, number], [number, number]]> = [
    [ls, rs],
    [ls, leftElbow],
    [leftElbow, leftWrist],
    [rs, rightElbow],
    [rightElbow, rightWrist],
    [neck, pelvis],
    [lh, rh],
    [lh, leftKnee],
    [leftKnee, leftAnkle],
    [rh, rightKnee],
    [rightKnee, rightAnkle],
  ];

  const joints: Array<[number, number]> = [
    ls,
    rs,
    leftWrist,
    rightWrist,
    leftKnee,
    rightKnee,
  ];

  return (
    <svg
      width="68"
      height="68"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx={head[0]} cy={head[1]} r="6.5" fill="#FDE047" />
      {segments.map(([a, b], idx) => (
        <line
          key={idx}
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke={highlight}
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
      {joints.map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="3" fill="#FDE047" />
      ))}
    </svg>
  );
}

function SquatSvg({ phase }: { phase: 0 | 1 }) {
  if (phase === 1) {
    return (
      <StickFigure
        highlight="#34D399"
        head={[40, 26]}
        shoulders={[
          [32, 37],
          [48, 37],
        ]}
        leftElbow={[22, 41]}
        leftWrist={[16, 39]}
        rightElbow={[58, 41]}
        rightWrist={[64, 39]}
        hips={[
          [33, 55],
          [47, 55],
        ]}
        leftKnee={[22, 57]}
        leftAnkle={[28, 72]}
        rightKnee={[58, 57]}
        rightAnkle={[52, 72]}
      />
    );
  }

  return (
    <StickFigure
      highlight="#7CC4FA"
      head={[40, 14]}
      shoulders={[
        [31, 25],
        [49, 25],
      ]}
      leftElbow={[24, 37]}
      leftWrist={[22, 49]}
      rightElbow={[56, 37]}
      rightWrist={[58, 49]}
      hips={[
        [33, 45],
        [47, 45],
      ]}
      leftKnee={[31, 59]}
      leftAnkle={[31, 73]}
      rightKnee={[49, 59]}
      rightAnkle={[49, 73]}
    />
  );
}

function JumpingJackSvg({ phase }: { phase: 0 | 1 }) {
  if (phase === 1) {
    return (
      <StickFigure
        highlight="#34D399"
        head={[40, 16]}
        shoulders={[
          [31, 27],
          [49, 27],
        ]}
        leftElbow={[20, 18]}
        leftWrist={[30, 8]}
        rightElbow={[60, 18]}
        rightWrist={[50, 8]}
        hips={[
          [33, 47],
          [47, 47],
        ]}
        leftKnee={[24, 60]}
        leftAnkle={[18, 73]}
        rightKnee={[56, 60]}
        rightAnkle={[62, 73]}
      />
    );
  }

  return (
    <StickFigure
      highlight="#7CC4FA"
      head={[40, 16]}
      shoulders={[
        [32, 27],
        [48, 27],
      ]}
      leftElbow={[26, 39]}
      leftWrist={[26, 51]}
      rightElbow={[54, 39]}
      rightWrist={[54, 51]}
      hips={[
        [35, 47],
        [45, 47],
      ]}
      leftKnee={[35, 60]}
      leftAnkle={[35, 73]}
      rightKnee={[45, 60]}
      rightAnkle={[45, 73]}
    />
  );
}

function TargetPoseSvg({ poseId }: { poseId: TargetPoseId }) {
  switch (poseId) {
    case 'hands_up':
      return (
        <StickFigure
          highlight="#34D399"
          head={[40, 18]}
          shoulders={[
            [31, 29],
            [49, 29],
          ]}
          leftElbow={[23, 20]}
          leftWrist={[27, 8]}
          rightElbow={[57, 20]}
          rightWrist={[53, 8]}
          hips={[
            [34, 49],
            [46, 49],
          ]}
          leftKnee={[33, 61]}
          leftAnkle={[33, 73]}
          rightKnee={[47, 61]}
          rightAnkle={[47, 73]}
        />
      );
    case 't_pose':
      return (
        <StickFigure
          highlight="#34D399"
          head={[40, 18]}
          shoulders={[
            [31, 29],
            [49, 29],
          ]}
          leftElbow={[19, 29]}
          leftWrist={[8, 29]}
          rightElbow={[61, 29]}
          rightWrist={[72, 29]}
          hips={[
            [34, 49],
            [46, 49],
          ]}
          leftKnee={[33, 61]}
          leftAnkle={[33, 73]}
          rightKnee={[47, 61]}
          rightAnkle={[47, 73]}
        />
      );
    case 'right_up':
      return (
        <StickFigure
          highlight="#34D399"
          head={[40, 18]}
          shoulders={[
            [31, 29],
            [49, 29],
          ]}
          leftElbow={[25, 41]}
          leftWrist={[25, 53]}
          rightElbow={[58, 19]}
          rightWrist={[54, 8]}
          hips={[
            [34, 49],
            [46, 49],
          ]}
          leftKnee={[33, 61]}
          leftAnkle={[33, 73]}
          rightKnee={[47, 61]}
          rightAnkle={[47, 73]}
        />
      );
    case 'left_up':
      return (
        <StickFigure
          highlight="#34D399"
          head={[40, 18]}
          shoulders={[
            [31, 29],
            [49, 29],
          ]}
          leftElbow={[22, 19]}
          leftWrist={[26, 8]}
          rightElbow={[55, 41]}
          rightWrist={[55, 53]}
          hips={[
            [34, 49],
            [46, 49],
          ]}
          leftKnee={[33, 61]}
          leftAnkle={[33, 73]}
          rightKnee={[47, 61]}
          rightAnkle={[47, 73]}
        />
      );
    case 'hands_on_hips':
      return (
        <StickFigure
          highlight="#34D399"
          head={[40, 18]}
          shoulders={[
            [31, 29],
            [49, 29],
          ]}
          leftElbow={[18, 39]}
          leftWrist={[33, 47]}
          rightElbow={[62, 39]}
          rightWrist={[47, 47]}
          hips={[
            [34, 49],
            [46, 49],
          ]}
          leftKnee={[33, 61]}
          leftAnkle={[33, 73]}
          rightKnee={[47, 61]}
          rightAnkle={[47, 73]}
        />
      );
  }
}

export function MissionDemoGuide({
  missionType,
  targetPoseId = 'hands_up',
  compact = false,
}: MissionDemoGuideProps) {
  const [phase, setPhase] = useState<0 | 1>(1);

  useEffect(() => {
    if (missionType !== 'squat' && missionType !== 'jumping_jack') return;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setPhase((prev) => (prev === 0 ? 1 : 0));
    }, 950);
    return () => window.clearInterval(interval);
  }, [missionType]);

  if (missionType === 'dance') return null;

  const isSquat = missionType === 'squat';
  const isJumpingJack = missionType === 'jumping_jack';

  const heading = isSquat
    ? 'Contoh Squat'
    : isJumpingJack
      ? 'Contoh Jumping Jack'
      : 'Contoh Pose';

  const stepLabel = isSquat
    ? phase === 1
      ? '1. Jongkok turun'
      : '2. Berdiri tegak'
    : isJumpingJack
      ? phase === 1
        ? '1. Angkat tangan + buka kaki'
        : '2. Turun tangan + rapat'
      : 'Tahan 1,5 detik';

  return (
    <div
      aria-label={`Panduan gerakan ${heading}`}
      className={`flex items-center gap-3 rounded-2xl border border-[var(--mw-sky)]/40 bg-[#0B0F19]/90 text-left text-[var(--mw-text-primary)] ${
        compact ? 'px-3 py-2' : 'px-4 py-3'
      }`}
    >
      <div className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-xl bg-[var(--mw-surface)]">
        {isSquat ? (
          <SquatSvg phase={phase} />
        ) : isJumpingJack ? (
          <JumpingJackSvg phase={phase} />
        ) : (
          <TargetPoseSvg poseId={targetPoseId} />
        )}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--mw-sky)]">
          {heading}
        </p>
        <p className="mt-0.5 text-sm font-extrabold text-[var(--mw-sun-bright)]">{stepLabel}</p>
        <p className="mt-0.5 text-xs text-[var(--mw-text-secondary)]">
          {isSquat
            ? 'Tekuk lutut turun penuh, lalu berdiri lagi untuk 1 hitungan.'
            : isJumpingJack
              ? 'Naikkan kedua tangan melewati kepala lalu turunkan ke samping.'
              : 'Ikuti bentuk posisi lengan pada gambar di samping.'}
        </p>
      </div>
    </div>
  );
}
