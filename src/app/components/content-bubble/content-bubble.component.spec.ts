/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// 1p-ONLY-IMPORTS: import {beforeEach, describe, expect, it}
import {initTestBed} from '../../testing/utils';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpClient} from '@angular/common/http';
import {ContentBubbleComponent} from './content-bubble.component';
import {ARTIFACT_SERVICE} from '../../core/services/interfaces/artifact';
import {SAFE_VALUES_SERVICE} from '../../core/services/interfaces/safevalues';
import {MockSafeValuesService} from '../../core/services/testing/mock-safevalues.service';
import {MARKDOWN_COMPONENT} from '../markdown/markdown.component.interface';
import {ChatPanelMessagesInjectionToken} from '../chat-panel/chat-panel.component.i18n';

describe('ContentBubbleComponent', () => {
  let fixture: ComponentFixture<ContentBubbleComponent>;
  let component: ContentBubbleComponent;

  beforeEach(async () => {
    initTestBed();  // required for 1p compat
    await TestBed.configureTestingModule({
      imports: [ContentBubbleComponent],
      providers: [
        {provide: HttpClient, useValue: {}},
        {
          provide: ARTIFACT_SERVICE,
          useValue: jasmine.createSpyObj('ArtifactService', ['loadArtifact']),
        },
        {provide: SAFE_VALUES_SERVICE, useClass: MockSafeValuesService},
        {
          provide: MARKDOWN_COMPONENT,
          useValue: class MockMarkdownComponent {},
        },
        {provide: ChatPanelMessagesInjectionToken, useValue: {}},
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentBubbleComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('getTextContent', () => {
    const toDataUrl = (text: string) => {
      const base64 = btoa(
        String.fromCharCode(...new TextEncoder().encode(text)),
      );
      return `data:text/plain;base64,${base64}`;
    };

    it('should decode multibyte UTF-8 content without garbling it', () => {
      const text = 'こんにちは 🌙 报告';
      expect(component['getTextContent'](toDataUrl(text))).toBe(text);
    });

    it('should still decode ASCII content', () => {
      const text = 'Hello, world!';
      expect(component['getTextContent'](toDataUrl(text))).toBe(text);
    });

    it('should return an empty string for a data URL without a comma', () => {
      expect(component['getTextContent']('no-comma-here')).toBe('');
    });

    it('should return an empty string for an empty data URL', () => {
      expect(component['getTextContent']('')).toBe('');
    });
  });

  describe('renderedContent sanitization', () => {
    it('should sanitize scripts, event handlers, and javascript: URLs while preserving safe HTML', () => {
      component.uiEvent = {
        event: {} as any,
        role: 'bot',
        renderedContent:
          '<div><a href="https://example.com">Safe Link</a>' +
          '<a href="javascript:alert(1)">Bad Link</a>' +
          '<img src="x" onerror="alert(1)">' +
          '<script>alert(1)</script></div>',
      };
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('script')).toBeNull();
      const img = el.querySelector('img');
      expect(img?.getAttribute('onerror')).toBeNull();
      const links = el.querySelectorAll('a');
      expect(links.length).toBe(2);
      expect(links[0].getAttribute('href')).toBe('https://example.com');
      expect(links[1].getAttribute('href')).not.toMatch(/^javascript:/i);
    });
  });
});
