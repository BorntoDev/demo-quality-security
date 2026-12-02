/// The states of a screen that loads data.
/// "Empty" is an [AsyncData] whose data has no items — each screen decides.
sealed class AsyncState<T> {
  const AsyncState();
}

final class AsyncLoading<T> extends AsyncState<T> {
  const AsyncLoading();
}

final class AsyncData<T> extends AsyncState<T> {
  const AsyncData(this.data);
  final T data;
}

final class AsyncError<T> extends AsyncState<T> {
  const AsyncError(this.message);
  final String message;
}
