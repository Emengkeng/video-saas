package production

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"testing"
	"time"
)

type mockHTTP func(*http.Request) *http.Response

func (f mockHTTP) RoundTrip(r *http.Request) (*http.Response, error) { return f(r), nil }
func reply(code int, b string) *http.Response {
	return &http.Response{StatusCode: code, Header: http.Header{"X-Request-Id": []string{"provider-123"}}, Body: io.NopCloser(strings.NewReader(b))}
}
func TestProviderContracts(t *testing.T) {
	t.Setenv("GENERATION_KEY_TEST", "hidden")
	ctx := context.Background()
	in := payload{Series: &seriesRevision{SeriesInput: SeriesInput{Settings: []ref{{ID: "room"}}, Cast: []ref{{ID: "actor", Voice: "private"}}}}, Prompt: "Hello", Seconds: 4}
	frame := simulator{}.Execute(ctx, operation{Request: Request{Kind: "image"}}).data
	plan := `{"shots":[{"setting":"room","cast":[],"framing":"wide","action":"Rain","seconds":4}]}`
	for model, spec := range catalog {
		t.Run(model, func(t *testing.T) {
			o := operation{Request: Request{Kind: spec.Kind}, Selected: &choice{ID: "TEST", Model: model, Provider: spec.Provider}, Input: in, AccountVoice: "alloy"}
			o.Input.VideoData = "Hello"
			o.Input.AudioData = "voice"
			posts := 0
			transport := mockHTTP(func(r *http.Request) *http.Response {
				if r.URL.Host == "v3.fal.media" || r.URL.Host == "cdn.runwayml.com" {
					if len(r.Header) > 0 {
						t.Fatal("credential leak")
					}
					if spec.Kind == "image" {
						return reply(200, string(frame))
					}
					return reply(200, "0000ftypisom00")
				}
				if r.Method == "GET" {
					if !strings.Contains(r.URL.Path, "/job1") {
						t.Fatal(r.URL)
					}
					if spec.Provider == "runway" {
						return reply(200, `{"status":"SUCCEEDED","output":["https://cdn.runwayml.com/file"]}`)
					}
					if strings.HasSuffix(r.URL.Path, "/status") {
						return reply(200, `{"status":"COMPLETED"}`)
					}
					return reply(200, `{"video":{"url":"https://v3.fal.media/file"},"images":[{"url":"https://v3.fal.media/file"}]}`)
				}
				posts++
				if spec.Kind == "lipsync" && r.URL.Path != "/fal-ai/sync-lipsync/v2" {
					t.Fatal(r.URL)
				}
				raw, _ := io.ReadAll(r.Body)
				if !json.Valid(raw) || strings.Contains(string(raw), "private") || !strings.Contains(string(raw), "Hello") {
					t.Fatal(string(raw))
				}
				switch spec.Provider {
				case "fal":
					if r.Header.Get("Authorization") != "Key hidden" {
						t.Fatal("fal auth")
					}
					return reply(202, `{"request_id":"job1"}`)
				case "runway":
					if r.Header.Get("X-Runway-Version") == "" {
						t.Fatal("version")
					}
					return reply(200, `{"id":"job1"}`)
				case "google":
					if r.Header.Get("x-goog-api-key") != "hidden" {
						t.Fatal("google auth")
					}
					part := fmt.Sprintf(`{"text":%q}`, plan)
					if spec.Kind == "image" {
						part = fmt.Sprintf(`{"inlineData":{"data":%q}}`, base64.StdEncoding.EncodeToString(frame))
					}
					return reply(200, `{"candidates":[{"content":{"parts":[`+part+`]}}]}`)
				case "elevenlabs":
					if r.Header.Get("xi-api-key") != "hidden" {
						t.Fatal("eleven auth")
					}
				case "openai":
					if r.Header.Get("Authorization") != "Bearer hidden" {
						t.Fatal("openai auth")
					}
					if spec.Kind == "plan" {
						return reply(200, fmt.Sprintf(`{"choices":[{"message":{"content":%q}}]}`, plan))
					}
				}
				return reply(200, "ID3audio")
			})
			p := providers{&http.Client{Transport: transport}}
			result := p.Execute(ctx, o)
			if result.trace != "provider-123" {
				t.Fatal("missing provider trace")
			}
			if result.pending {
				o.Remote = result.remote
				result = p.Execute(ctx, o)
			}
			if len(result.data) == 0 || posts != 1 {
				t.Fatalf("posts %d missing output", posts)
			}
		})
	}
}
func TestRoutingAndUncertainResponses(t *testing.T) {
	t.Setenv("GENERATION_MODE", "")
	if g, err := openGeneration(context.Background(), nil); g != nil || err != nil {
		t.Fatal("enabled by default")
	}
	list := []choice{{Quality: 90, Price: 12}, {Quality: 70, Price: 8}, {Quality: 30, Price: 5}}
	for mode, want := range map[string]int{"economy": 30, "balanced": 70, "cinematic": 90} {
		rank(list, mode)
		if list[0].Quality != want {
			t.Fatal(mode)
		}
	}
	d := deployment{Environment: "simulate", Route: Route{ID: "TEST", Model: "gpt-4o-mini-tts", Quality: 60, Limit: 1, Enabled: true, Daily: 10, Monthly: 100, Micros: 1, Credits: 1, Voices: map[string]string{"voice": "alloy"}}}
	now := time.Now()
	ok := func() bool {
		return eligible(d, Request{Kind: "voice", Commercial: true}, payload{Voice: "voice"}, now)
	}
	if ok() {
		t.Fatal("unlicensed")
	}
	d.Commercial = true
	d.License = "test"
	d.ValidUntil = now.Add(time.Minute)
	if !ok() {
		t.Fatal("missing eligible")
	}
	d.HoldUntil = d.ValidUntil
	if ok() {
		t.Fatal("cooldown")
	}
	d.HoldUntil = time.Time{}
	d.ValidUntil = now
	if ok() {
		t.Fatal("expired")
	}
	t.Setenv("GENERATION_KEY_TEST", "test")
	for _, code := range []int{200, 401, 403, 429, 500, 504} {
		p := providers{&http.Client{Transport: mockHTTP(func(*http.Request) *http.Response { return reply(code, "invalid") })}}
		out := p.Execute(context.Background(), operation{Selected: &choice{ID: "TEST", Provider: "openai"}, Request: Request{Kind: "voice"}})
		if out.declined != (code == 401 || code == 403 || code == 429) || len(out.data) > 0 {
			t.Fatal(code)
		}
	}
}
