import { Repository, In } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { Question } from '../entities/question.entity';
import { QuestionAnswer } from '../entities/question-answer.entity';

export class QuestionService {
  private questionRepository: Repository<Question>;
  private answerRepository: Repository<QuestionAnswer>;

  constructor() {
    this.questionRepository = postgresDataSource.getRepository(Question);
    this.answerRepository = postgresDataSource.getRepository(QuestionAnswer);
  }

  async createQuestion(eventId: number, questionData: Partial<Question>): Promise<Question> {
    const question = this.questionRepository.create({
      ...questionData,
      event_id: eventId
    });
    return await this.questionRepository.save(question);
  }

  async getQuestions(eventId: number, includeInactive = false): Promise<Question[]> {
    const queryBuilder = this.questionRepository.createQueryBuilder('question')
      .where('question.event_id = :eventId', { eventId })
      .orderBy('question.sort_order', 'ASC')
      .addOrderBy('question.created_at', 'ASC');

    if (!includeInactive) {
      queryBuilder.andWhere('question.is_active = :isActive', { isActive: true });
    }

    return await queryBuilder.getMany();
  }

  async getQuestion(questionId: number, eventId?: number): Promise<Question | null> {
    const queryBuilder = this.questionRepository.createQueryBuilder('question')
      .where('question.id = :questionId', { questionId });

    if (eventId) {
      queryBuilder.andWhere('question.event_id = :eventId', { eventId });
    }

    return await queryBuilder.getOne();
  }

  async updateQuestion(questionId: number, eventId: number, questionData: Partial<Question>): Promise<Question | null> {
    await this.questionRepository.update(
      { id: questionId, event_id: eventId },
      questionData
    );
    return await this.getQuestion(questionId, eventId);
  }

  async deleteQuestion(questionId: number, eventId: number): Promise<boolean> {
    const result = await this.questionRepository.delete({
      id: questionId,
      event_id: eventId
    });
    return (result.affected ?? 0) > 0;
  }

  async sortQuestions(eventId: number, questionIds: number[]): Promise<void> {
    const questions = await this.questionRepository.find({
      where: { event_id: eventId, id: In(questionIds) }
    });

    for (let i = 0; i < questionIds.length; i++) {
      const question = questions.find(q => q.id === questionIds[i]);
      if (question) {
        question.sort_order = i;
        await this.questionRepository.save(question);
      }
    }
  }

  async createAnswer(answerData: Partial<QuestionAnswer>): Promise<QuestionAnswer> {
    const answer = this.answerRepository.create(answerData);
    return await this.answerRepository.save(answer);
  }

  async getAnswers(questionId: number): Promise<QuestionAnswer[]> {
    return await this.answerRepository.find({
      where: { question_id: questionId },
      relations: ['attendee', 'order']
    });
  }

  async getAnswersByEvent(eventId: number): Promise<QuestionAnswer[]> {
    return await this.answerRepository.createQueryBuilder('answer')
      .leftJoinAndSelect('answer.question', 'question')
      .leftJoinAndSelect('answer.attendee', 'attendee')
      .leftJoinAndSelect('answer.order', 'order')
      .where('question.event_id = :eventId', { eventId })
      .getMany();
  }

  async updateAnswer(answerId: number, answerData: Partial<QuestionAnswer>): Promise<QuestionAnswer | null> {
    await this.answerRepository.update(answerId, answerData);
    return await this.answerRepository.findOne({
      where: { id: answerId },
      relations: ['question', 'attendee', 'order']
    });
  }

  async deleteAnswer(answerId: number): Promise<boolean> {
    const result = await this.answerRepository.delete(answerId);
    return (result.affected ?? 0) > 0;
  }

  async getQuestionStatistics(eventId: number): Promise<any> {
    const questions = await this.getQuestions(eventId);
    const stats = [];

    for (const question of questions) {
      const answers = await this.getAnswers(question.id);
      const totalAnswers = answers.length;

      let valueStats = {};
      if (question.type === 'select' || question.type === 'radio' || question.type === 'checkbox') {
        const valueCounts = answers.reduce((acc: Record<string, number>, answer) => {
          const value = answer.answer;
          acc[value] = (acc[value] || 0) + 1;
          return acc;
        }, {});
        valueStats = valueCounts;
      }

      stats.push({
        question_id: question.id,
        question_title: question.title,
        question_type: question.type,
        total_answers: totalAnswers,
        value_statistics: valueStats
      });
    }

    return stats;
  }
}

