import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  beforeAll,
  vi,
  type Mock,
  type MockInstance,
} from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditorModal from '../app/components/EditorModal';
import { deleteCurriculum } from '../app/services/curriculumService';
import { navigateTo } from '@/lib/navigation';

// Mock next/dynamic so MDEditor renders synchronously in tests as a controlled textarea
vi.mock('next/dynamic', () => ({
  default: () => {
    return function MockMDEditor(props: any) {
      return (
        <textarea
          data-testid="md-editor"
          placeholder="Enter lesson content in Markdown format..."
          value={props.value || ''}
          onChange={(e) => props.onChange && props.onChange(e.target.value)}
        />
      );
    };
  },
}));

// Mock @uiw/react-md-editor
vi.mock('@uiw/react-md-editor', () => ({
  __esModule: true,
  default: function MockMDEditor(props: any) {
    return (
      <textarea
        data-testid="md-editor"
        placeholder="Enter lesson content in Markdown format..."
        value={props.value || ''}
        onChange={(e) => props.onChange && props.onChange(e.target.value)}
      />
    );
  },
}));

// Mock curriculumService
vi.mock('../app/services/curriculumService', () => ({
  deleteCurriculum: vi.fn(),
}));

// Mock navigation utility
vi.mock('@/lib/navigation', () => ({
  reloadPage: vi.fn(),
  navigateTo: vi.fn(),
}));

// Mock react-syntax-highlighter to simplify rendering and avoid ESM parsing issues in JSDOM
vi.mock('react-syntax-highlighter', () => ({
  Prism: function MockSyntaxHighlighter({ children, language }: any) {
    return (
      <pre data-testid="syntax-highlighter" data-language={language}>
        {children}
      </pre>
    );
  },
}));

// Mock scratchblocks-react to simplify rendering Scratch blocks
vi.mock('scratchblocks-react', () => ({
  default: function MockScratchBlocks({ children }: any) {
    return <div data-testid="scratch-blocks">{children}</div>;
  },
}));

// Setup mutable role mock for useSession
let mockRole = 'editor';
vi.mock('@/lib/useSession', () => ({
  useSession: () => ({
    session: { role: mockRole, isLoggedIn: true, username: mockRole },
    loading: false,
    logout: vi.fn(),
    refreshSession: vi.fn(),
  }),
}));

describe('EditorModal component', () => {
  const mockOnSave = vi.fn();
  const mockOnHide = vi.fn();
  const dummyCurriculum = {
    id: 'lesson-1',
    title: 'Lesson 1',
    course: 'scratch1A',
    lessonNumber: 1,
    content: 'Content for lesson 1',
  };

  let confirmSpy: MockInstance;

  beforeAll(() => {
    // Set the path to simulate editing a lesson on the lesson details page
    window.history.pushState({}, 'Test Page', '/cs/scratch1A/lesson/1');
  });

  beforeEach(() => {
    mockRole = 'editor';
    confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
  });

  afterEach(() => {
    confirmSpy.mockRestore();
  });

  it('renders nothing when show is false', () => {
    render(
      <EditorModal
        show={false}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );
    expect(screen.queryByText('Curriculum Editor')).not.toBeInTheDocument();
  });

  it('renders Editor UI when show is true and user is editor', () => {
    render(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    expect(screen.getByText('Curriculum Editor')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Lesson title')).toHaveValue('Lesson 1');
    expect(screen.getByPlaceholderText('Enter lesson content in Markdown format...')).toHaveValue(
      'Content for lesson 1'
    );
    expect(screen.getByRole('button', { name: /Delete/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
  });

  it('renders Access Denied UI when show is true but user is viewer', () => {
    mockRole = 'viewer';

    render(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    expect(screen.queryByText('Curriculum Editor')).not.toBeInTheDocument();
    expect(screen.getByText('Curriculum Editor Access')).toBeInTheDocument();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText('You need to login as an editor to make edits.')).toBeInTheDocument();
  });

  it('asks for confirmation when Delete is clicked and proceeds if confirmed', async () => {
    confirmSpy.mockReturnValueOnce(true);
    (deleteCurriculum as Mock).mockResolvedValueOnce(undefined);

    render(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    const deleteBtn = screen.getByRole('button', { name: /Delete/i });
    fireEvent.click(deleteBtn);

    expect(window.confirm).toHaveBeenCalledWith(
      'Are you sure you want to delete this lesson? This cannot be undone.'
    );
    await waitFor(() => {
      expect(navigateTo).toHaveBeenCalledWith('/cs/scratch1A');
    });
    expect(deleteCurriculum).toHaveBeenCalledWith('lesson-1');
    expect(mockOnHide).toHaveBeenCalled();
  });

  it('asks for confirmation when Delete is clicked and stops if cancelled', async () => {
    confirmSpy.mockReturnValueOnce(false);

    render(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    const deleteBtn = screen.getByRole('button', { name: /Delete/i });
    fireEvent.click(deleteBtn);

    expect(window.confirm).toHaveBeenCalledWith(
      'Are you sure you want to delete this lesson? This cannot be undone.'
    );
    expect(deleteCurriculum).not.toHaveBeenCalled();
    expect(mockOnHide).not.toHaveBeenCalled();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('resets form state when modal is reopened after cancelling unsaved edits', () => {
    const { rerender } = render(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    const titleInput = screen.getByPlaceholderText('Lesson title');
    fireEvent.change(titleInput, { target: { value: 'Unsaved Title Edit' } });
    expect(titleInput).toHaveValue('Unsaved Title Edit');

    // Close modal (show=false)
    rerender(
      <EditorModal
        show={false}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    // Reopen modal (show=true)
    rerender(
      <EditorModal
        show={true}
        onHide={mockOnHide}
        curriculumData={dummyCurriculum}
        onSave={mockOnSave}
      />
    );

    // Unsaved edits should be discarded and reset back to original curriculumData.title
    expect(screen.getByPlaceholderText('Lesson title')).toHaveValue('Lesson 1');
  });
});
