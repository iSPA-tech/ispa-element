import 'package:ispa_element/ispa_element.dart';
import 'package:flutter/widgets.dart';

/// One example on a page of the gallery: a name and what it shows.
class GalleryEntry {
  const GalleryEntry(this.name, this.builder);

  final String name;
  final WidgetBuilder builder;
}

/// The examples of a page under each other.
class GalleryList extends StatelessWidget {
  const GalleryList(this.entries, {super.key});

  final List<GalleryEntry> entries;

  @override
  Widget build(BuildContext context) {
    final theme = IspaTheme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final entry in entries) ...[
          Semantics(
            header: true,
            child: Text(
              entry.name,
              style: theme.text(13, weight: FontWeight.w500, color: theme.colors.inkMuted),
            ),
          ),
          const SizedBox(height: 10),
          Builder(builder: entry.builder),
          const SizedBox(height: 32),
        ],
      ],
    );
  }
}

/// Keeps a value for a controlled component on a page.
class Holds<T> extends StatefulWidget {
  const Holds(this.initial, this.builder, {super.key});

  final T initial;
  final Widget Function(BuildContext context, T value, ValueChanged<T> onChanged) builder;

  @override
  State<Holds<T>> createState() => _HoldsState<T>();
}

class _HoldsState<T> extends State<Holds<T>> {
  late T _value = widget.initial;

  @override
  Widget build(BuildContext context) => widget.builder(context, _value, (value) => setState(() => _value = value));
}
