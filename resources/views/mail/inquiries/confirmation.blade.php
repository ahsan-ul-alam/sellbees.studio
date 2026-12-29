<x-mail::message>
# Thank you, {{ $greetingName }}

@foreach ($paragraphs as $paragraph)
{{ $paragraph }}

@endforeach
@if ($service || $budget || $timeline)
**Your inquiry**

<x-mail::table>
| | |
|:--|:--|
@if ($service)
| Service | {{ $service }} |
@endif
@if ($budget)
| Budget | {{ $budget }} |
@endif
@if ($timeline)
| Timeline | {{ $timeline }} |
@endif
</x-mail::table>
@endif

Need to add something? Just reply to this email.

{{ $studioName }}<br>
{{ $websiteUrl }}
</x-mail::message>
