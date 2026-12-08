import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import CourseLessonsPage from '../app/[track]/[course]/page';
import { getCurriculumByCourse, saveCurriculum } from '../app/services/curriculumService';

// Mock the router params dynamically
let mockParams = { track: 'cs', course: 'scratch1A' };
vi.mock('react', async () => {
  const originalReact = await vi.importActual<typeof import('react')>('react');
  const use = (_promise: any) => mockParams;
  // The page calls `React.use(params)`, so the default export needs it too.
  return { ...originalReact, default: { ...originalReact, use }, use };
});

// Mock curriculumService functions
vi.mock('../app/services/curriculumService', () => ({
  getCurriculumByCourse: vi.fn(),
  saveCurriculum: vi.fn(),
}));

// Mock EditorModal component to avoid complexity in this test
vi.mock('../app/components/EditorModal', () => ({
  default: function MockEditorModal({ show, onHide, onSave }: any) {
    if (!show) return null;
    return (
      <div data-testid="editor-modal">
        <button onClick={onHide}>Close</button>
        <button onClick={() => onSave({ course: 'scratch1A', lessonNumber: 1, title: 'New' })}>
          Save
        </button>
      </div>
    );
  },
}));

// Simple Error Boundary for testing throwing components
class TestErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div data-testid="error-boundary">
          <h1>Error Caught</h1>
          <p>{this.state.error?.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

describe('CourseLessonsPage component', () => {
  const dummyLessons = [
    {
      id: '1',
      course: 'scratch1A',
      lessonNumber: 1,
      title: 'Intro to Scratch',
      moduleTitle: 'Intro',
      content: '...',
    },
    {
      id: '2',
      course: 'scratch1A',
      lessonNumber: 2,
      title: 'Scratch Motion',
      moduleTitle: 'Intro',
      content: '...',
    },
  ];

  beforeEach(() => {
    mockParams = { track: 'cs', course: 'scratch1A' };
  });

  it('renders loading spinner initially', async () => {
    (getCurriculumByCourse as Mock).mockReturnValue(new Promise(() => {})); // Never resolves
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });
    render(<CourseLessonsPage params={params} />);

    expect(screen.getByText('Loading lessons list...')).toBeInTheDocument();
  });

  it('renders loaded lessons correctly', async () => {
    (getCurriculumByCourse as Mock).mockResolvedValue(dummyLessons);
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });
    render(<CourseLessonsPage params={params} />);

    // Wait for loading to finish and lessons to show
    expect(await screen.findByText('Lesson 1: Intro to Scratch')).toBeInTheDocument();
    expect(screen.getByText('Lesson 2: Scratch Motion')).toBeInTheDocument();
    expect(screen.getByText('Scratch 1A Curriculum')).toBeInTheDocument();
  });

  it('shows empty state when no lessons are found', async () => {
    (getCurriculumByCourse as Mock).mockResolvedValue([]);
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });
    render(<CourseLessonsPage params={params} />);

    expect(await screen.findByText('No lessons found for Scratch 1A')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add First Lesson' })).toBeInTheDocument();
  });

  it('opens editor modal when Add New Lesson is clicked and saves', async () => {
    (getCurriculumByCourse as Mock).mockResolvedValue(dummyLessons);
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });
    render(<CourseLessonsPage params={params} />);

    // Wait for load
    await screen.findByText('Lesson 1: Intro to Scratch');

    const addBtn = screen.getByRole('button', { name: 'Add New Lesson' });
    fireEvent.click(addBtn);

    // Modal should render
    expect(screen.getByTestId('editor-modal')).toBeInTheDocument();

    // Click save in mocked modal
    (saveCurriculum as Mock).mockResolvedValueOnce('new-doc-id');
    const saveBtn = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(saveCurriculum).toHaveBeenCalled();
      expect(getCurriculumByCourse).toHaveBeenCalledTimes(2); // Initial + Reload
    });
  });

  it('renders error alert when loading fails', async () => {
    (getCurriculumByCourse as Mock).mockRejectedValueOnce(new Error('Firestore network error'));
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });

    render(
      <TestErrorBoundary>
        <CourseLessonsPage params={params} />
      </TestErrorBoundary>
    );

    expect(await screen.findByTestId('error-boundary')).toBeInTheDocument();
    expect(screen.getByText('Firestore network error')).toBeInTheDocument();
  });

  it('throws error when track is invalid', async () => {
    mockParams = { track: 'invalid', course: 'scratch1A' };
    const params = Promise.resolve({ track: 'invalid', course: 'scratch1A' });
    render(
      <TestErrorBoundary>
        <CourseLessonsPage params={params} />
      </TestErrorBoundary>
    );

    expect(await screen.findByTestId('error-boundary')).toBeInTheDocument();
    expect(screen.getByText('Track not found')).toBeInTheDocument();
  });

  it('shows a link to the fall course when the spring course is empty but the fall course has lessons', async () => {
    mockParams = { track: 'cs', course: 'scratch1B' };
    (getCurriculumByCourse as Mock).mockImplementation((course: string) =>
      Promise.resolve(course === 'scratch1A' ? dummyLessons : [])
    );
    const params = Promise.resolve({ track: 'cs', course: 'scratch1B' });
    render(<CourseLessonsPage params={params} />);

    expect(await screen.findByText(/No lessons found for Scratch 1B/)).toBeInTheDocument();
    const fallLink = await screen.findByRole('link', {
      name: /2 lessons were found for Scratch 1A/,
    });
    expect(fallLink).toHaveAttribute('href', '/cs/scratch1A');
  });

  it('does not show a fall course link when the fall course is also empty', async () => {
    mockParams = { track: 'cs', course: 'scratch1B' };
    (getCurriculumByCourse as Mock).mockResolvedValue([]);
    const params = Promise.resolve({ track: 'cs', course: 'scratch1B' });
    render(<CourseLessonsPage params={params} />);

    expect(await screen.findByText('No lessons found for Scratch 1B')).toBeInTheDocument();
    expect(screen.queryByText(/were found for/)).not.toBeInTheDocument();
  });

  it('does not attempt a fall course lookup for a fall ("A") course', async () => {
    (getCurriculumByCourse as Mock).mockResolvedValue([]);
    const params = Promise.resolve({ track: 'cs', course: 'scratch1A' });
    render(<CourseLessonsPage params={params} />);

    expect(await screen.findByText('No lessons found for Scratch 1A')).toBeInTheDocument();
    expect(getCurriculumByCourse).toHaveBeenCalledTimes(1);
  });

  it('throws error when course is invalid', async () => {
    mockParams = { track: 'cs', course: 'invalid-course' };
    const params = Promise.resolve({ track: 'cs', course: 'invalid-course' });
    render(
      <TestErrorBoundary>
        <CourseLessonsPage params={params} />
      </TestErrorBoundary>
    );

    expect(await screen.findByTestId('error-boundary')).toBeInTheDocument();
    expect(screen.getByText('Class not found')).toBeInTheDocument();
  });
});
