import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MissionDemoGuide } from './MissionDemoGuide';

describe('MissionDemoGuide', () => {
  it('renders visual demo for Squat with clear step cue', () => {
    const { container } = render(<MissionDemoGuide missionType="squat" />);
    expect(screen.getByText('Contoh Squat')).toBeInTheDocument();
    expect(screen.getByText(/Tekuk lutut turun penuh/i)).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders visual demo for Jumping Jack with clear step cue', () => {
    const { container } = render(<MissionDemoGuide missionType="jumping_jack" />);
    expect(screen.getByText('Contoh Jumping Jack')).toBeInTheDocument();
    expect(screen.getByText(/Naikkan kedua tangan melewati kepala/i)).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders static pose diagrams for all 5 Pose Targets and nothing for dance', () => {
    const poses = ['hands_up', 't_pose', 'right_up', 'left_up', 'hands_on_hips'] as const;
    for (const pose of poses) {
      const { container, unmount } = render(
        <MissionDemoGuide missionType="pose_target" targetPoseId={pose} />,
      );
      expect(screen.getByText('Contoh Pose')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
      unmount();
    }

    const { container } = render(<MissionDemoGuide missionType="dance" />);
    expect(container).toBeEmptyDOMElement();
  });
});
