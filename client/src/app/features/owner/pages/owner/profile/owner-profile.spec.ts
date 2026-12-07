import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Owner } from '../owner';
import { OwnerProfile } from './owner-profile';

describe('OwnerProfile', () => {
  let component: OwnerProfile;
  let fixture: ComponentFixture<OwnerProfile>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnerProfile],
      providers: [{ provide: Owner, useValue: {} }],
    }).compileComponents();

    fixture = TestBed.createComponent(OwnerProfile);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
