import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { CheckInList } from '../entities/check-in-list.entity';
import { CheckIn } from '../entities/check-in.entity';
import { EventEntity } from '../../events/entities/event.entity';
import { AttendeeEntity } from '../../attendees/entities/attendee.entity';
import { UserEntity } from '../../users/entities/user.entity';

export interface CreateCheckInListDto {
  name: string;
  description?: string;
  is_active?: boolean;
  starts_at?: Date;
  ends_at?: Date;
  settings?: any;
  event_id: number;
}

export interface UpdateCheckInListDto {
  name?: string;
  description?: string;
  is_active?: boolean;
  starts_at?: Date;
  ends_at?: Date;
  settings?: any;
}

export interface CreateCheckInDto {
  attendee_id: number;
  check_in_list_id: number;
  checked_in_by: number;
  notes?: string;
  metadata?: any;
}

export class CheckInService {
  private checkInListRepository: Repository<CheckInList>;
  private checkInRepository: Repository<CheckIn>;
  private eventRepository: Repository<EventEntity>;
  private attendeeRepository: Repository<AttendeeEntity>;
  private userRepository: Repository<UserEntity>;

  constructor() {
    this.checkInListRepository = postgresDataSource.getRepository(CheckInList);
    this.checkInRepository = postgresDataSource.getRepository(CheckIn);
    this.eventRepository = postgresDataSource.getRepository(EventEntity);
    this.attendeeRepository = postgresDataSource.getRepository(AttendeeEntity);
    this.userRepository = postgresDataSource.getRepository(UserEntity);
  }

  // Check-in List Operations
  async createCheckInList(data: CreateCheckInListDto): Promise<CheckInList> {
    const event = await this.eventRepository.findOne({ where: { id: data.event_id } });
    if (!event) {
      throw new Error('Event not found');
    }

    const checkInList = this.checkInListRepository.create(data);
    return await this.checkInListRepository.save(checkInList);
  }

  async getCheckInLists(eventId: number, page: number = 1, limit: number = 20): Promise<{ data: CheckInList[], total: number }> {
    const [data, total] = await this.checkInListRepository.findAndCount({
      where: { event_id: eventId },
      relations: ['event'],
      order: { created_at: 'DESC' },
      take: limit,
      skip: (page - 1) * limit
    });

    return { data, total };
  }

  async getCheckInListById(id: number): Promise<CheckInList | null> {
    return await this.checkInListRepository.findOne({
      where: { id },
      relations: ['event', 'checkIns', 'checkIns.attendee', 'checkIns.checkedInBy']
    });
  }

  async updateCheckInList(id: number, data: UpdateCheckInListDto): Promise<CheckInList | null> {
    await this.checkInListRepository.update(id, data);
    return await this.getCheckInListById(id);
  }

  async deleteCheckInList(id: number): Promise<boolean> {
    const result = await this.checkInListRepository.delete(id);
    return result.affected! > 0;
  }

  // Check-in Operations
  async checkInAttendee(data: CreateCheckInDto): Promise<CheckIn> {
    // Validate attendee exists
    const attendee = await this.attendeeRepository.findOne({ where: { id: data.attendee_id } });
    if (!attendee) {
      throw new Error('Attendee not found');
    }

    // Validate check-in list exists
    const checkInList = await this.checkInListRepository.findOne({ where: { id: data.check_in_list_id } });
    if (!checkInList) {
      throw new Error('Check-in list not found');
    }

    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: data.checked_in_by } });
    if (!user) {
      throw new Error('User not found');
    }

    // Check if already checked in
    const existingCheckIn = await this.checkInRepository.findOne({
      where: {
        attendee_id: data.attendee_id,
        check_in_list_id: data.check_in_list_id
      }
    });

    if (existingCheckIn) {
      throw new Error('Attendee already checked in to this list');
    }

    const checkIn = this.checkInRepository.create({
      ...data,
      checked_in_at: new Date()
    });

    // Update attendee check-in status
    await this.attendeeRepository.update(data.attendee_id, {
      check_in_status: 'checked_in' as any,
      checked_in_at: new Date()
    });

    return await this.checkInRepository.save(checkIn);
  }

  async getCheckIns(checkInListId: number, page: number = 1, limit: number = 20): Promise<{ data: CheckIn[], total: number }> {
    const [data, total] = await this.checkInRepository.findAndCount({
      where: { check_in_list_id: checkInListId },
      relations: ['attendee', 'checkInList', 'checkedInBy'],
      order: { checked_in_at: 'DESC' },
      take: limit,
      skip: (page - 1) * limit
    });

    return { data, total };
  }

  async getCheckInById(id: number): Promise<CheckIn | null> {
    return await this.checkInRepository.findOne({
      where: { id },
      relations: ['attendee', 'checkInList', 'checkedInBy']
    });
  }

  async undoCheckIn(id: number): Promise<boolean> {
    const checkIn = await this.checkInRepository.findOne({
      where: { id },
      relations: ['attendee']
    });

    if (!checkIn) {
      return false;
    }

    // Update attendee status back to not checked in
    await this.attendeeRepository.update(checkIn.attendee_id, {
      check_in_status: 'not_checked_in' as any,
      checked_in_at: null as any
    });

    const result = await this.checkInRepository.delete(id);
    return result.affected! > 0;
  }

  async getEventCheckInStats(eventId: number): Promise<{
    total_attendees: number;
    checked_in_count: number;
    check_in_rate: number;
  }> {
    const totalAttendees = await this.attendeeRepository.count({
      where: { event_id: eventId }
    });

    const checkedInCount = await this.attendeeRepository.count({
      where: {
        event_id: eventId,
        check_in_status: 'checked_in' as any
      }
    });

    const checkInRate = totalAttendees > 0 ? (checkedInCount / totalAttendees) * 100 : 0;

    return {
      total_attendees: totalAttendees,
      checked_in_count: checkedInCount,
      check_in_rate: Math.round(checkInRate * 100) / 100
    };
  }
}