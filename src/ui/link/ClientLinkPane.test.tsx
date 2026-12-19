import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { analyze } from '../../engine';
import { ClientLinkPane } from './ClientLinkPane';

describe('ClientLinkPane', () => {
  it('preselects Missing questions even when there are more than four questions', () => {
    const result = analyze('Build a modern website quickly.');
    const askedTopics: string[] = [];
    const missingQuestionIndexes = result.questions.flatMap((question, index) =>
      result.findings.some((finding) => finding.id === question.findingId && finding.label === 'Missing')
        ? [index]
        : [],
    );

    expect(result.questions.length).toBeGreaterThan(4);
    expect(missingQuestionIndexes.length).toBeGreaterThan(0);

    render(
      <ClientLinkPane
        result={result}
        issuedLinks={[]}
        importedHashes={[]}
        askedTopics={askedTopics}
        onIssueLink={() => {}}
        onImportReply={() => {}}
      />,
    );

    for (const index of missingQuestionIndexes) {
      expect(screen.getByRole('checkbox', { name: `Include question ${index + 1}` })).toHaveProperty(
        'checked',
        true,
      );
    }
  });

  it('offers Back to review below the message when no questions remain', () => {
    const result = { ...analyze('Build a modern website quickly.'), questions: [] };
    const askedTopics: string[] = [];
    const onBackToReview = vi.fn();
    render(
      <ClientLinkPane
        result={result}
        issuedLinks={[]}
        importedHashes={[]}
        askedTopics={askedTopics}
        onBackToReview={onBackToReview}
        onIssueLink={() => {}}
        onImportReply={() => {}}
      />,
    );

    const completeMessage = screen.getByText(
      /All required questions from this brief have already been asked or confirmed/i,
    );
    const backButton = screen.getByRole('button', { name: 'Back to review' });
    expect(
      completeMessage.compareDocumentPosition(backButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(backButton);
    expect(onBackToReview).toHaveBeenCalledOnce();
  });
});
